import type { Transaction } from '../types.ts'
import { SUBSCRIPTION_BRANDS, type SubscriptionBrand } from './subscription-brands.ts'

export type SubscriptionCadence = 'weekly' | 'monthly' | 'quarterly' | 'half-yearly' | 'yearly'

/**
 * active      – last renewal is recent enough for its billing cycle
 * due         – the expected renewal date has passed, but not by enough to call it stopped
 * inactive    – no renewal seen for well over a billing cycle
 * unconfirmed – too few payments (or too irregular) to know whether it repeats
 */
export type SubscriptionStatus = 'active' | 'due' | 'inactive' | 'unconfirmed'

export interface SubscriptionPayment {
  date: string
  amount: number
  /** renewal: counts towards cadence and price. extra: one-off purchase. verification: card check. */
  kind: 'renewal' | 'extra' | 'verification'
}

export interface Subscription {
  id: string
  name: string
  /** Brand id with a bundled logo, or null when the merchant isn't recognised. */
  logo: string | null
  manageUrl: string | null
  status: SubscriptionStatus
  cadence: SubscriptionCadence | null
  /** Average renewal over the last 3 months, or the latest renewal when none fall in that window. */
  averageCharge: number
  /** averageCharge spread per month, so quarterly and yearly plans compare with monthly ones. */
  monthlyCost: number | null
  /** Everything paid to this merchant in the last 3 months, extras included. */
  paidLast3Months: number
  /** Renewals differ enough that the next charge can't be predicted exactly (usage billing). */
  isVariable: boolean
  priceChange: { from: number; to: number; date: string } | null
  lastPaidDate: string
  lastPaidAmount: number
  nextRenewalDate: string | null
  firstPaidDate: string
  totalPaid: number
  /** Names this merchant appeared under in bank alerts. */
  receivers: string[]
  /** Newest first. */
  payments: SubscriptionPayment[]
}

export interface SubscriptionsResult {
  asOf: string
  windowStart: string
  subscriptions: Subscription[]
}

const DAY_MS = 86_400_000

const CADENCES: Record<SubscriptionCadence, { min: number; max: number; months: number; grace: number }> = {
  weekly: { min: 5, max: 9, months: 7 / 30.4375, grace: 4 },
  monthly: { min: 24, max: 41, months: 1, grace: 12 },
  quarterly: { min: 80, max: 102, months: 3, grace: 20 },
  'half-yearly': { min: 165, max: 200, months: 6, grace: 25 },
  yearly: { min: 340, max: 395, months: 12, grace: 30 },
}

/** Only recent billing decides the cycle: people switch between monthly and yearly plans. */
const RECENT_GAPS = 6
const RECENT_LABELS = 6
const PRICE_CHANGE_THRESHOLD = 0.08
const SAME_PRICE_TOLERANCE = 0.035
/** Older price changes are history, not news. */
const PRICE_CHANGE_MAX_AGE_DAYS = 120

const SUBSCRIPTION_CATEGORY = /subscri/i
const GENERIC_RECEIVER = /^(personal contact|unknown|other|)$/
const CORPORATE_SUFFIX = /\b(private|pvt|limited|ltd|llc|inc|corp|india|technologies|services)\b/g
const TOP_UP = /\b(credits?|top ?up|recharge)\b/

function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .replace(/^vpa\s+/, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function parseAmount(value: string | undefined): number {
  return Number.parseFloat((value ?? '').replace(/,/g, '')) || 0
}

/** True when the words differ by at most one insertion, deletion or substitution. */
function isOneEditAway(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && i < b.length && a[i] === b[i]) i += 1
  const restA = a.slice(i)
  const restB = b.slice(i)
  return restA.slice(1) === restB.slice(1) || restA === restB.slice(1) || restA.slice(1) === restB
}

/**
 * Finds the brand behind a bank alert's receiver ("OPENAI *CHATGPT SUBSCR" → ChatGPT).
 * Aliases must match whole words. Typos are only forgiven in long words, where a single wrong
 * letter can't turn one merchant into another.
 */
export function matchSubscriptionBrand(receiver: string): SubscriptionBrand | null {
  const name = normalizeName(receiver)
  if (!name) return null

  const padded = ` ${name} `
  let best: { brand: SubscriptionBrand; length: number } | null = null
  for (const brand of SUBSCRIPTION_BRANDS) {
    for (const alias of brand.aliases) {
      if (padded.includes(` ${alias} `) && alias.length > (best?.length ?? 0)) {
        best = { brand, length: alias.length }
      }
    }
  }
  if (best) return best.brand

  const words = name.split(' ').filter((word) => word.length >= 6)
  for (const brand of SUBSCRIPTION_BRANDS) {
    for (const alias of brand.aliases) {
      if (alias.length >= 7 && !alias.includes(' ') && words.some((word) => isOneEditAway(word, alias))) {
        return brand
      }
    }
  }
  return null
}

function toDay(date: string): number {
  return Math.round(Date.parse(`${date.slice(0, 10)}T00:00:00Z`) / DAY_MS)
}

function fromDay(day: number): string {
  return new Date(day * DAY_MS).toISOString().slice(0, 10)
}

/** Adds calendar months, keeping month-end billing in range (31 Jan + 1 month = 28 Feb). */
export function addMonths(date: string, months: number): string {
  const [year, month, day] = date.slice(0, 10).split('-').map(Number)
  const lastDay = new Date(Date.UTC(year, month - 1 + months + 1, 0)).getUTCDate()
  return new Date(Date.UTC(year, month - 1 + months, Math.min(day, lastDay))).toISOString().slice(0, 10)
}

function median(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
const round = (value: number) => Math.round(value * 100) / 100
const isSamePrice = (a: number, b: number) => Math.abs(a - b) <= Math.max(a, b) * SAME_PRICE_TOLERANCE

function detectCadence(days: number[]): SubscriptionCadence | null {
  const gaps = days.slice(1).map((day, index) => day - days[index]).slice(-RECENT_GAPS)
  let best: { cadence: SubscriptionCadence; score: number } | null = null

  for (const [cadence, { min, max }] of Object.entries(CADENCES) as Array<
    [SubscriptionCadence, (typeof CADENCES)[SubscriptionCadence]]
  >) {
    // Newer gaps weigh slightly more, which settles ties in favour of the current plan.
    const score = sum(gaps.map((gap, index) => (gap >= min && gap <= max ? 1 + index * 0.05 : 0)))
    if (score > (best?.score ?? 0)) best = { cadence, score }
  }

  // At least a third of the gaps must agree; missed alerts and pauses explain the rest.
  return best && best.score >= gaps.length / 3 ? best.cadence : null
}

function classifyPayments(charges: Array<{ date: string; amount: number; isTopUp: boolean }>): SubscriptionPayment[] {
  // Several charges on one day are one bill (Cloudflare splits plan and usage).
  const byDay = new Map<string, { date: string; amount: number; isTopUp: boolean }>()
  for (const charge of charges) {
    const key = `${charge.date}${charge.isTopUp ? '+' : ''}`
    const existing = byDay.get(key)
    if (existing) existing.amount += charge.amount
    else byDay.set(key, { ...charge })
  }
  const bills = [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date))

  return bills.map((bill, index) => {
    // Compare with neighbouring bills only, so years of price rises don't look like outliers.
    const nearby = bills
      .slice(Math.max(0, index - 6), index + 7)
      .filter((other) => other !== bill && !other.isTopUp)
      .map((other) => other.amount)
    const typical = median(nearby)
    const amount = round(bill.amount)
    let kind: SubscriptionPayment['kind'] = 'renewal'
    if (bill.isTopUp) kind = 'extra'
    else if (typical > 0 && amount <= 5 && amount < typical * 0.2) kind = 'verification'
    else if (nearby.length >= 3 && amount > typical * 3 && !nearby.some((other) => isSamePrice(other, amount))) {
      kind = 'extra'
    }
    return { date: bill.date, amount, kind }
  })
}

function findPriceChange(renewals: SubscriptionPayment[], today: number): Subscription['priceChange'] {
  for (let index = renewals.length - 1; index >= 2; index -= 1) {
    const current = renewals[index]
    const previous = renewals[index - 1]
    if (today - toDay(current.date) > PRICE_CHANGE_MAX_AGE_DAYS) return null
    if (Math.abs(current.amount - previous.amount) / previous.amount < PRICE_CHANGE_THRESHOLD) continue
    // A real price change is a step: steady before it and steady since.
    const steadyBefore = isSamePrice(previous.amount, renewals[index - 2].amount)
    const steadyAfter = renewals.slice(index).every((payment) => isSamePrice(payment.amount, current.amount))
    return steadyBefore && steadyAfter ? { from: previous.amount, to: current.amount, date: current.date } : null
  }
  return null
}

function titleCase(value: string): string {
  return value === value.toUpperCase() || value === value.toLowerCase()
    ? value.toLowerCase().replace(/(^|[\s.\-])([a-z])/g, (_, lead: string, letter: string) => lead + letter.toUpperCase())
    : value
}

export function buildSubscriptions(transactions: Transaction[], asOf: string): SubscriptionsResult {
  const today = toDay(asOf)
  const windowStart = addMonths(asOf, -3)
  const groups = new Map<string, { brand: SubscriptionBrand | null; items: Transaction[] }>()

  for (const transaction of transactions) {
    const receiver = transaction.Receiver ?? ''
    const date = transaction.Date ?? ''
    if (!/^\d{4}-\d{2}-\d{2}/.test(date) || date.slice(0, 10) > asOf) continue
    // Fully reimbursed or zero-value alerts aren't renewals.
    if (parseAmount(transaction.Amount) <= 0) continue
    const name = normalizeName(receiver)
    if (GENERIC_RECEIVER.test(name)) continue

    const brand = matchSubscriptionBrand(receiver)
    const key = brand?.id ?? (name.replace(CORPORATE_SUFFIX, ' ').replace(/\s+/g, ' ').trim() || name)
    const group = groups.get(key) ?? { brand, items: [] }
    group.items.push(transaction)
    groups.set(key, group)
  }

  const subscriptions: Subscription[] = []
  for (const [key, { brand, items }] of groups) {
    items.sort((a, b) => a.Date.localeCompare(b.Date))
    const newest = items[items.length - 1]
    // The AI sometimes files one merchant under two categories, so one odd label mustn't hide it.
    const labels = items.slice(-RECENT_LABELS).map((item) => SUBSCRIPTION_CATEGORY.test(item.Classification ?? ''))
    const isLabelled = labels[labels.length - 1] || labels.filter(Boolean).length * 2 >= labels.length
    if (!brand?.subscriptionOnly && !isLabelled) continue

    const payments = classifyPayments(
      items.map((item) => ({
        date: item.Date.slice(0, 10),
        amount: parseAmount(item.Amount),
        isTopUp: TOP_UP.test(normalizeName(item.Receiver)),
      }))
    )
    const renewals = payments.filter((payment) => payment.kind === 'renewal')
    const reference = renewals.length > 0 ? renewals : payments
    const last = reference[reference.length - 1]
    const cadence = detectCadence(renewals.map((payment) => toDay(payment.date)))

    let nextRenewalDate: string | null = null
    let status: SubscriptionStatus = 'unconfirmed'
    if (cadence) {
      const rule = CADENCES[cadence]
      nextRenewalDate = cadence === 'weekly' ? fromDay(toDay(last.date) + 7) : addMonths(last.date, rule.months)
      const overdue = today - toDay(nextRenewalDate)
      status = overdue <= 0 ? 'active' : overdue <= rule.grace ? 'due' : 'inactive'
      if (status === 'inactive') nextRenewalDate = null
    }

    const recentRenewals = renewals.filter((payment) => payment.date > windowStart)
    const averageCharge = recentRenewals.length > 0
      ? sum(recentRenewals.map((payment) => payment.amount)) / recentRenewals.length
      : last.amount
    const priceChange = findPriceChange(renewals, today)
    // One step is a price rise; repeated jumps mean usage-based billing.
    const jumps = renewals.slice(-4).filter((payment, index, latest) => {
      const previous = latest[index - 1]
      return previous && Math.abs(payment.amount - previous.amount) / previous.amount >= PRICE_CHANGE_THRESHOLD
    }).length
    const isVariable = !priceChange && jumps >= 2

    subscriptions.push({
      id: key,
      name: brand?.name ?? titleCase(newest.Receiver.trim()),
      logo: brand && !brand.noLogo ? brand.id : null,
      manageUrl: brand?.manageUrl ?? null,
      status,
      cadence,
      averageCharge: round(averageCharge),
      monthlyCost: cadence ? round(averageCharge / CADENCES[cadence].months) : null,
      paidLast3Months: round(sum(payments.filter((payment) => payment.date > windowStart).map((payment) => payment.amount))),
      isVariable,
      priceChange,
      lastPaidDate: last.date,
      lastPaidAmount: last.amount,
      nextRenewalDate,
      firstPaidDate: payments[0].date,
      totalPaid: round(sum(payments.map((payment) => payment.amount))),
      receivers: [...new Set(items.map((item) => item.Receiver.trim()))],
      payments: [...payments].reverse(),
    })
  }

  return { asOf, windowStart, subscriptions }
}
