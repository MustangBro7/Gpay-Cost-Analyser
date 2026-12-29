"use client"

import * as React from "react"
import {
  CalendarClock,
  CreditCard,
  History,
  Loader2,
  Repeat,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
  Wallet,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { StatCard } from "@/components/ui/StatCard"
import { SubscriptionDetailsDialog } from "@/components/ui/SubscriptionDetailsDialog"
import { SubscriptionLogo } from "@/components/ui/SubscriptionLogo"
import { SubscriptionStatusBadge } from "@/components/ui/SubscriptionStatusBadge"
import {
  CADENCE_UNIT,
  daysBetween,
  describeDaysAway,
  formatSubscriptionAmount as formatAmount,
  isOngoing,
} from "@/lib/subscriptions"
import { formatTransactionDateKey } from "@/lib/transactionDate"
import { cn } from "@/lib/utils"
import { Subscription, SubscriptionsResponse } from "@/types/Subscription"

type SortKey = "cost" | "renewal"

const UPCOMING_DAYS = 30

function sortSubscriptions(items: Subscription[], sort: SortKey) {
  return [...items].sort((a, b) =>
    sort === "cost"
      ? (b.monthlyCost ?? 0) - (a.monthlyCost ?? 0)
      : (a.nextRenewalDate ?? "9999").localeCompare(b.nextRenewalDate ?? "9999")
  )
}

function renewalText(subscription: Subscription, asOf: string) {
  if (!subscription.nextRenewalDate) return null
  const days = daysBetween(asOf, subscription.nextRenewalDate)
  if (days < 0) return `Expected ${describeDaysAway(days)}`
  if (days <= 7) return `Renews ${describeDaysAway(days)}`
  return `Renews ${formatTransactionDateKey(subscription.nextRenewalDate, days > 180)}`
}

function SubscriptionRow({
  subscription,
  asOf,
  onSelect,
}: {
  subscription: Subscription
  asOf: string
  onSelect: (id: string) => void
}) {
  const { cadence, monthlyCost, priceChange, status } = subscription
  const ongoing = isOngoing(subscription)
  const PriceArrow = priceChange && priceChange.to > priceChange.from ? TrendingUp : TrendingDown
  const lastPaid = `${cadence ? "Renewed" : "Paid"} ${formatTransactionDateKey(
    subscription.lastPaidDate,
    daysBetween(subscription.lastPaidDate, asOf) > 180
  )}`

  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(subscription.id)}
        className="flex w-full min-w-0 items-center gap-3 rounded-[1.25rem] border border-border/60 bg-muted/20 p-3 text-left outline-none transition hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring/50 sm:gap-4 sm:p-4"
      >
        <SubscriptionLogo
          name={subscription.name}
          logo={subscription.logo}
          className={cn(status === "inactive" && "opacity-60 grayscale")}
        />
        <span className="min-w-0 flex-1 space-y-0.5">
          <span className="flex min-w-0 items-center gap-2">
            <span className="min-w-0 truncate text-sm font-medium sm:text-base">{subscription.name}</span>
            <SubscriptionStatusBadge status={status} className="hidden sm:inline-flex" />
            {status === "due" ? <SubscriptionStatusBadge status={status} className="sm:hidden" /> : null}
          </span>
          <span className="block truncate text-xs text-muted-foreground sm:text-sm">{lastPaid}</span>
          {priceChange ? (
            <span
              className={cn(
                "flex items-center gap-1 text-xs font-medium",
                priceChange.to > priceChange.from
                  ? "text-rose-700 dark:text-rose-300"
                  : "text-emerald-700 dark:text-emerald-300"
              )}
            >
              <PriceArrow className="size-3 shrink-0" aria-hidden />
              <span className="truncate">
                {priceChange.to > priceChange.from ? "Up" : "Down"} from {formatAmount(priceChange.from)}
              </span>
            </span>
          ) : null}
        </span>
        <span className="shrink-0 space-y-0.5 text-right">
          <span className="block text-sm font-semibold tabular-nums sm:text-base">
            {subscription.isVariable && ongoing ? "~" : ""}
            {formatAmount(monthlyCost ?? subscription.lastPaidAmount)}
            {monthlyCost !== null ? (
              <span className="text-xs font-normal text-muted-foreground"> /mo</span>
            ) : null}
          </span>
          {cadence && cadence !== "monthly" ? (
            <span className="block text-xs text-muted-foreground">
              {formatAmount(subscription.averageCharge)} / {CADENCE_UNIT[cadence]}
            </span>
          ) : null}
          {ongoing ? (
            <span className={cn("block text-xs", status === "due" ? "text-amber-700 dark:text-amber-300" : "text-muted-foreground")}>
              {renewalText(subscription, asOf)}
            </span>
          ) : null}
        </span>
      </button>
    </li>
  )
}

function SortToggle({ value, onChange }: { value: SortKey; onChange: (value: SortKey) => void }) {
  const options: Array<{ value: SortKey; label: string }> = [
    { value: "cost", label: "Highest cost" },
    { value: "renewal", label: "Next renewal" },
  ]
  return (
    <div role="radiogroup" aria-label="Sort subscriptions" className="flex w-fit gap-1 rounded-full bg-muted/60 p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "h-8 rounded-full px-3 text-xs font-medium outline-none transition focus-visible:ring-2 focus-visible:ring-ring/50",
            value === option.value
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

function MessageCard({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: typeof Repeat
  title: string
  description: string
  action?: React.ReactNode
}) {
  return (
    <Card className="rounded-[1.75rem] border-dashed border-border/70 bg-card/85 shadow-sm">
      <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Icon className="size-6" />
        </span>
        <div className="space-y-1.5">
          <CardTitle className="text-xl font-semibold tracking-tight">{title}</CardTitle>
          <CardDescription className="mx-auto max-w-md leading-6">{description}</CardDescription>
        </div>
        {action}
      </CardContent>
    </Card>
  )
}

export function SubscriptionsView({
  data,
  hasError,
  onRetry,
}: {
  data: SubscriptionsResponse | null
  hasError: boolean
  onRetry: () => void
}) {
  const [sort, setSort] = React.useState<SortKey>("cost")
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const [isDetailsOpen, setIsDetailsOpen] = React.useState(false)

  const groups = React.useMemo(() => {
    const items = data?.subscriptions ?? []
    const byLastPaid = (a: Subscription, b: Subscription) => b.lastPaidDate.localeCompare(a.lastPaidDate)
    return {
      ongoing: items.filter(isOngoing),
      inactive: items.filter((item) => item.status === "inactive").sort(byLastPaid),
      unconfirmed: items.filter((item) => item.status === "unconfirmed").sort(byLastPaid),
    }
  }, [data])

  if (!data) {
    return hasError ? (
      <MessageCard
        icon={TriangleAlert}
        title="Couldn't load your subscriptions"
        description="Check your connection and try again."
        action={
          <Button variant="outline" className="h-10 rounded-full px-4" onClick={onRetry}>
            Try again
          </Button>
        }
      />
    ) : (
      <div role="status" className="flex items-center justify-center gap-2 py-20 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        Looking through your payments
      </div>
    )
  }

  if (data.subscriptions.length === 0) {
    return (
      <MessageCard
        icon={Repeat}
        title="No subscriptions found yet"
        description="Services like Netflix or Spotify appear here after their first payment. To add another one, change its transaction's classification to Subscriptions."
      />
    )
  }

  const { asOf } = data
  const { ongoing, inactive, unconfirmed } = groups
  const monthlyTotal = ongoing.reduce((total, item) => total + (item.monthlyCost ?? 0), 0)
  const paidRecently = data.subscriptions.reduce((total, item) => total + item.paidLast3Months, 0)
  const upcoming = sortSubscriptions(
    ongoing.filter(
      (item) => item.nextRenewalDate && daysBetween(asOf, item.nextRenewalDate) <= UPCOMING_DAYS
    ),
    "renewal"
  )
  const upcomingTotal = upcoming.reduce((total, item) => total + item.averageCharge, 0)
  const selected = data.subscriptions.find((item) => item.id === selectedId) ?? null
  const openDetails = (id: string) => {
    setSelectedId(id)
    setIsDetailsOpen(true)
  }

  return (
    <>
      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Card className="relative col-span-2 min-w-0 gap-3 overflow-hidden rounded-[1.75rem] border-transparent bg-primary py-5 text-primary-foreground shadow-lg">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full bg-primary-foreground/10 blur-2xl"
          />
          <CardHeader className="relative gap-2.5">
            <CardDescription className="flex items-center gap-2.5 text-primary-foreground/80">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-foreground/15">
                <Wallet className="size-4" />
              </span>
              Monthly cost
            </CardDescription>
            <CardTitle className="text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">
              {formatAmount(monthlyTotal)}
            </CardTitle>
          </CardHeader>
          <CardContent className="relative pt-0 text-sm text-primary-foreground/80">
            {ongoing.length} active · about {formatAmount(monthlyTotal * 12)} a year
          </CardContent>
        </Card>
        <StatCard
          icon={CalendarClock}
          label={`Next ${UPCOMING_DAYS} days`}
          value={formatAmount(upcomingTotal)}
          hint={`${upcoming.length} renewal${upcoming.length === 1 ? "" : "s"} expected.`}
          className="min-w-0"
        />
        <StatCard
          icon={History}
          label="Last 3 months"
          value={formatAmount(paidRecently)}
          hint={`Paid since ${formatTransactionDateKey(data.windowStart)}, one-offs included.`}
          className="min-w-0"
        />
      </section>

      <div className="grid grid-cols-1 items-start gap-4 sm:gap-6 xl:grid-cols-12">
        <Card className="min-w-0 rounded-[1.75rem] border-border/70 bg-card/90 shadow-sm xl:col-span-8">
          <CardHeader className="flex flex-col gap-3 px-4 sm:flex-row sm:items-start sm:justify-between sm:px-6">
            <div className="space-y-1.5">
              <CardTitle className="flex items-center gap-2 text-base font-semibold tracking-tight">
                <span className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Repeat className="size-4" />
                </span>
                Active subscriptions
              </CardTitle>
              <CardDescription>Monthly cost is the average renewal over the last 3 months.</CardDescription>
            </div>
            {ongoing.length > 1 ? <SortToggle value={sort} onChange={setSort} /> : null}
          </CardHeader>
          <CardContent className="px-4 sm:px-6">
            {ongoing.length > 0 ? (
              <ul className="space-y-2">
                {sortSubscriptions(ongoing, sort).map((item) => (
                  <SubscriptionRow key={item.id} subscription={item} asOf={asOf} onSelect={openDetails} />
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Nothing is renewing right now.</p>
            )}
          </CardContent>
        </Card>

        <Card className="min-w-0 rounded-[1.75rem] border-border/70 bg-card/90 shadow-sm xl:col-span-4">
          <CardHeader className="px-4 sm:px-6">
            <CardTitle className="flex items-center gap-2 text-base font-semibold tracking-tight">
              <span className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                <CalendarClock className="size-4" />
              </span>
              Coming up
            </CardTitle>
            <CardDescription>Expected in the next {UPCOMING_DAYS} days, based on past payments.</CardDescription>
          </CardHeader>
          <CardContent className="px-4 sm:px-6">
            {upcoming.length > 0 ? (
              <ol className="divide-y divide-border/60">
                {upcoming.map((item) => {
                  const days = daysBetween(asOf, item.nextRenewalDate!)
                  return (
                    <li key={item.id} className="py-1 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        onClick={() => openDetails(item.id)}
                        className="-mx-2 flex w-[calc(100%+1rem)] min-w-0 items-center gap-3 rounded-xl px-2 py-1.5 text-left outline-none transition hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring/50"
                      >
                      <SubscriptionLogo name={item.name} logo={item.logo} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{item.name}</span>
                        <span className="block text-xs text-muted-foreground">
                          {formatTransactionDateKey(item.nextRenewalDate!)} · {days < 0 ? "expected " : ""}
                          {describeDaysAway(days)}
                        </span>
                      </span>
                      <span className="shrink-0 text-sm font-medium tabular-nums">
                        {item.isVariable ? "~" : ""}
                        {formatAmount(item.averageCharge)}
                      </span>
                      </button>
                    </li>
                  )
                })}
              </ol>
            ) : (
              <p className="text-sm text-muted-foreground">No renewals expected.</p>
            )}
          </CardContent>
        </Card>

        {[
          {
            title: "Inactive",
            icon: History,
            items: inactive,
            description: "No renewal arrived when one was expected. Shown at the price you last paid.",
          },
          {
            title: "Not enough history",
            icon: CreditCard,
            items: unconfirmed,
            description: "Paid too few times to know if they repeat, so they aren't in your monthly cost.",
          },
        ]
          .filter((section) => section.items.length > 0)
          .map((section) => (
            <Card
              key={section.title}
              className="min-w-0 rounded-[1.75rem] border-border/70 bg-card/90 shadow-sm xl:col-span-6"
            >
              <CardHeader className="px-4 sm:px-6">
                <CardTitle className="flex items-center gap-2 text-base font-semibold tracking-tight">
                  <span className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <section.icon className="size-4" />
                  </span>
                  {section.title}
                </CardTitle>
                <CardDescription>{section.description}</CardDescription>
              </CardHeader>
              <CardContent className="px-4 sm:px-6">
                <ul className="space-y-2">
                  {section.items.map((item) => (
                    <SubscriptionRow key={item.id} subscription={item} asOf={asOf} onSelect={openDetails} />
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
      </div>

      <SubscriptionDetailsDialog
        subscription={selected}
        open={isDetailsOpen}
        asOf={asOf}
        onOpenChange={setIsDetailsOpen}
      />
    </>
  )
}
