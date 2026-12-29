import { Subscription, SubscriptionCadence } from "@/types/Subscription"

export const CADENCE_LABEL: Record<SubscriptionCadence, string> = {
  weekly: "Weekly",
  monthly: "Monthly",
  quarterly: "Every 3 months",
  "half-yearly": "Every 6 months",
  yearly: "Yearly",
}

/** Follows a price, as in "₹499 / 3 mo". */
export const CADENCE_UNIT: Record<SubscriptionCadence, string> = {
  weekly: "week",
  monthly: "mo",
  quarterly: "3 mo",
  "half-yearly": "6 mo",
  yearly: "year",
}

/** Active includes renewals that are only a few days late: money is still expected to leave. */
export function isOngoing(subscription: Subscription) {
  return subscription.status === "active" || subscription.status === "due"
}

export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000)
}

export function describeDaysAway(days: number) {
  if (days === 0) return "today"
  if (days === 1) return "tomorrow"
  if (days === -1) return "yesterday"
  return days > 0 ? `in ${days} days` : `${-days} days ago`
}

/** Whole rupees, except small amounts where the paise matter. */
export function formatSubscriptionAmount(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: value > 0 && value < 10 ? 2 : 0,
  }).format(value)
}
