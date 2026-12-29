export type SubscriptionCadence = "weekly" | "monthly" | "quarterly" | "half-yearly" | "yearly"
export type SubscriptionStatus = "active" | "due" | "inactive" | "unconfirmed"

export interface SubscriptionPayment {
  date: string
  amount: number
  kind: "renewal" | "extra" | "verification"
}

/** Mirrors the backend's `Subscription` (services/subscriptions.ts), where the fields are explained. */
export interface Subscription {
  id: string
  name: string
  logo: string | null
  manageUrl: string | null
  status: SubscriptionStatus
  cadence: SubscriptionCadence | null
  averageCharge: number
  monthlyCost: number | null
  paidLast3Months: number
  isVariable: boolean
  priceChange: { from: number; to: number; date: string } | null
  lastPaidDate: string
  lastPaidAmount: number
  nextRenewalDate: string | null
  firstPaidDate: string
  totalPaid: number
  receivers: string[]
  payments: SubscriptionPayment[]
}

export interface SubscriptionsResponse {
  asOf: string
  windowStart: string
  subscriptions: Subscription[]
}
