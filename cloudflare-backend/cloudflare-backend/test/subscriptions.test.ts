import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addMonths, buildSubscriptions, matchSubscriptionBrand } from '../src/services/subscriptions.ts'

const TODAY = '2026-12-29'
const pay = (Receiver: string, Amount: string, day: string, Classification = 'Subscriptions') => ({
  Receiver, Amount, Classification, Date: `${day} 10:00:00`,
})
const only = (items: ReturnType<typeof pay>[]) => {
  const { subscriptions } = buildSubscriptions(items, TODAY)
  assert.equal(subscriptions.length, 1)
  return subscriptions[0]
}

test('recognises brands behind bank alert names', () => {
  const cases: Array<[string, string | null]> = [
    ['OPENAI *CHATGPT SUBSCR', 'chatgpt'], ['ANTHROPIC* CLAUDE SUB 5', 'claude'], ['NETFLIX COM', 'netflix'],
    ['Novi Digital Entertainment Private Ltd', 'jiohotstar'], ['Apple Media Services', 'apple'],
    ['Netflx Com', 'netflix'], ['Cloudflare, Inc.', 'cloudflare'], ['Google Play', 'google-play'],
    ['Amazon', null], ['Asha Example', null], ['Contact Lens Shop', null], ['Google India Digital Services', null],
    ['Swiggy', null], ['Pineapple Store', null], ['Factory Outlet', null],
  ]
  for (const [receiver, id] of cases) assert.equal(matchSubscriptionBrand(receiver)?.id ?? null, id, receiver)
})

test('merges merchant names and skips card checks', () => {
  const sub = only([
    pay('Spotify India Pvt Ltd', '1.00', '2026-09-20'), pay('Spotify India', '299', '2026-09-27'),
    pay('Spotify India Pvt Ltd', '299', '2026-10-28'), pay('Spotify', '299', '2026-11-27'), pay('Spotify', '299', '2026-12-28'),
  ])
  assert.deepEqual([sub.status, sub.cadence, sub.monthlyCost, sub.lastPaidDate, sub.nextRenewalDate], ['active', 'monthly', 299, '2026-12-28', '2027-01-28'])
  assert.equal(sub.payments.at(-1)?.kind, 'verification')
})

test('spreads quarterly and yearly plans per month', () => {
  const quarterly = only([pay('JioHotstar', '499', '2026-04-11'), pay('JioHotstar', '499', '2026-07-11'), pay('JioHotstar', '499', '2026-10-11')])
  assert.deepEqual([quarterly.cadence, quarterly.averageCharge, quarterly.monthlyCost], ['quarterly', 499, 166.33])
  const yearly = only([pay('GoDaddy', '1200', '2024-08-01'), pay('GoDaddy', '1200', '2025-08-01'), pay('GoDaddy', '1200', '2026-08-01')])
  assert.deepEqual([yearly.cadence, yearly.monthlyCost, yearly.status, yearly.paidLast3Months], ['yearly', 100, 'active', 0])
})

test('one-off purchases do not change price or schedule', () => {
  const sub = only([
    ...['08-21', '09-21', '10-21', '11-21', '12-21'].map((day) => pay('Google Play', '130', `2026-${day}`)),
    pay('Google Play', '2499', '2026-10-23'),
  ])
  assert.deepEqual([sub.averageCharge, sub.nextRenewalDate, sub.paidLast3Months], [130, '2027-01-21', 2889])
})

test('separates due, inactive and unconfirmed', () => {
  const months = (last: string, count: number) => Array.from({ length: count }, (_, i) => pay('Netflix', '199', addMonths(last, i - count + 1)))
  assert.equal(only(months('2026-11-23', 4)).status, 'due')
  const stopped = only(months('2026-10-23', 4))
  assert.deepEqual([stopped.status, stopped.nextRenewalDate], ['inactive', null])
  const single = only(months('2026-12-16', 1))
  assert.deepEqual([single.status, single.monthlyCost], ['unconfirmed', null])
})

test('tells price changes from usage billing', () => {
  const priced = (amounts: number[]) => only(amounts.map((a, i) => pay('Cloudflare', String(a), addMonths('2026-12-13', i - amounts.length + 1))))
  assert.deepEqual(priced([99, 99, 99, 75, 75, 75]).priceChange, { from: 99, to: 75, date: '2026-10-13' })
  assert.equal(priced([99, 99, 99, 75, 75, 75]).isVariable, false)
  const usage = priced([563, 666, 1302, 550, 554])
  assert.deepEqual([usage.priceChange, usage.isVariable], [null, true])
})

test('investments, blanks, refunds and future payments are ignored', () => {
  const { subscriptions } = buildSubscriptions([
    pay('Groww Autopay', '1000', '2026-09-01'), pay('Groww Autopay', '1000', '2026-10-01', 'Investments'), pay('Groww Autopay', '1000', '2026-11-01', 'Investments'),
    pay('Personal Contact', '99', '2026-12-01'), pay('Netflix', '0', '2026-12-01'), pay('Netflix', '199', '2027-01-05'),
    { ...pay('x', '10', '2026-12-01'), Receiver: null as unknown as string },
  ], TODAY)
  assert.deepEqual(subscriptions, [])
})

test('one odd category does not hide a subscription', () => {
  const sub = only([
    pay('Cloudflare', '550', '2026-10-26'), pay('Cloudflare', '550', '2026-11-26'), pay('Cloudflare', '550', '2026-12-26', 'Cloud Services'),
  ])
  assert.equal(sub.status, 'active')
})

test('keeps month-end renewals in range', () => {
  assert.equal(addMonths('2026-01-31', 1), '2026-02-28')
  assert.equal(addMonths('2026-11-30', 3), '2027-02-28')
})
