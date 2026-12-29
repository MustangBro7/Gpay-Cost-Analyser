"use client"

import * as React from "react"
import { ExternalLink } from "lucide-react"
import { Bar, BarChart, Cell, XAxis } from "recharts"
import { Button } from "@/components/ui/button"
import { ChartContainer, ChartTooltip } from "@/components/ui/chart"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { SubscriptionLogo } from "@/components/ui/SubscriptionLogo"
import { SubscriptionStatusBadge } from "@/components/ui/SubscriptionStatusBadge"
import {
  CADENCE_LABEL,
  daysBetween,
  describeDaysAway,
  formatSubscriptionAmount as formatAmount,
} from "@/lib/subscriptions"
import { formatTransactionDateKey } from "@/lib/transactionDate"
import { Subscription, SubscriptionPayment } from "@/types/Subscription"

const CHART_PAYMENTS = 12
const LIST_PAYMENTS = 6

const PAYMENT_KIND_LABEL: Record<SubscriptionPayment["kind"], string | null> = {
  renewal: null,
  extra: "One-off",
  verification: "Card check",
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-2xl border border-border/60 bg-muted/20 p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium">{children}</dd>
    </div>
  )
}

export function SubscriptionDetailsDialog({
  subscription,
  open,
  asOf,
  onOpenChange,
}: {
  subscription: Subscription | null
  open: boolean
  asOf: string
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="grid-cols-[minmax(0,1fr)] gap-5 rounded-[1.75rem] p-5 sm:max-w-lg sm:p-6">
        {subscription ? <Details key={subscription.id} subscription={subscription} asOf={asOf} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function Details({ subscription, asOf }: { subscription: Subscription; asOf: string }) {
  const [showAll, setShowAll] = React.useState(false)
  const { cadence, payments, priceChange, nextRenewalDate, monthlyCost } = subscription
  const chart = payments
    .filter((payment) => payment.kind === "renewal")
    .slice(0, CHART_PAYMENTS)
    .reverse()
  const visiblePayments = showAll ? payments : payments.slice(0, LIST_PAYMENTS)
  const otherNames = subscription.receivers.filter(
    (receiver) => receiver.toLowerCase() !== subscription.name.toLowerCase()
  )

  return (
    <>
      <DialogHeader className="flex-row items-center gap-3 pr-8 text-left">
        <SubscriptionLogo name={subscription.name} logo={subscription.logo} size="lg" />
        <div className="min-w-0 space-y-1.5">
          <DialogTitle className="truncate text-xl font-semibold tracking-tight">
            {subscription.name}
          </DialogTitle>
          <div className="flex flex-wrap items-center gap-2">
            <SubscriptionStatusBadge status={subscription.status} />
            <DialogDescription>{cadence ? CADENCE_LABEL[cadence] : "No repeat pattern yet"}</DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <div>
        <p className="text-3xl font-semibold tracking-tight tabular-nums">
          {formatAmount(monthlyCost ?? subscription.averageCharge)}
          {monthlyCost !== null ? (
            <span className="text-base font-normal text-muted-foreground"> / month</span>
          ) : null}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {monthlyCost === null
            ? "Latest payment. Another one will show whether it repeats."
            : cadence !== "monthly"
              ? `${formatAmount(subscription.averageCharge)} per renewal, spread across each month.`
              : subscription.status === "inactive"
                ? "What it cost when you last paid."
                : "Average renewal over the last 3 months."}
        </p>
      </div>

      {chart.length > 1 ? (
        <ChartContainer
          config={{ amount: { label: "Paid", color: "var(--chart-1)" } }}
          className="aspect-auto h-32 w-full"
        >
          {/* Without this the dialog's autofocus lands on the chart and opens its tooltip. */}
          <BarChart accessibilityLayer={false} data={chart} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              minTickGap={24}
              tickFormatter={(date: string) => formatTransactionDateKey(date)}
            />
            <ChartTooltip
              cursor={{ fill: "var(--muted)" }}
              content={({ active, payload }) => {
                const payment = payload?.[0]?.payload as SubscriptionPayment | undefined
                return active && payment ? (
                  <div className="rounded-xl border border-border/70 bg-background px-3 py-2 text-xs shadow-lg">
                    <p className="text-muted-foreground">{formatTransactionDateKey(payment.date, true)}</p>
                    <p className="font-medium tabular-nums">{formatAmount(payment.amount)}</p>
                  </div>
                ) : null
              }}
            />
            <Bar dataKey="amount" radius={[6, 6, 2, 2]} maxBarSize={36} isAnimationActive={false}>
              {chart.map((payment, index) => (
                <Cell
                  key={payment.date}
                  fill="var(--chart-1)"
                  fillOpacity={index === chart.length - 1 ? 1 : 0.45}
                />
              ))}
            </Bar>
          </BarChart>
        </ChartContainer>
      ) : null}

      <dl className="grid grid-cols-2 gap-2">
        <Fact label={cadence ? "Last renewed" : "Last paid"}>
          {formatTransactionDateKey(subscription.lastPaidDate, true)}
        </Fact>
        <Fact label={subscription.status === "due" ? "Was expected" : "Next expected"}>
          {nextRenewalDate
            ? `${formatTransactionDateKey(nextRenewalDate)} (${describeDaysAway(daysBetween(asOf, nextRenewalDate))})`
            : subscription.status === "inactive"
              ? "None expected"
              : "Not known yet"}
        </Fact>
        <Fact label="Paid in last 3 months">{formatAmount(subscription.paidLast3Months)}</Fact>
        <Fact label={`Paid since ${formatTransactionDateKey(subscription.firstPaidDate, true)}`}>
          {formatAmount(subscription.totalPaid)}
        </Fact>
      </dl>

      {priceChange ? (
        <p className="text-sm text-muted-foreground">
          Price {priceChange.to > priceChange.from ? "went up" : "dropped"} from{" "}
          <span className="font-medium text-foreground">{formatAmount(priceChange.from)}</span> to{" "}
          <span className="font-medium text-foreground">{formatAmount(priceChange.to)}</span> on{" "}
          {formatTransactionDateKey(priceChange.date, true)}.
        </p>
      ) : null}

      <div>
        <h3 className="text-sm font-medium">Payment history</h3>
        <ul className="mt-2 divide-y divide-border/60">
          {visiblePayments.map((payment, index) => (
            <li key={`${payment.date}-${index}`} className="flex items-center gap-2 py-2 text-sm">
              <span className="text-muted-foreground">{formatTransactionDateKey(payment.date, true)}</span>
              {PAYMENT_KIND_LABEL[payment.kind] ? (
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                  {PAYMENT_KIND_LABEL[payment.kind]}
                </span>
              ) : null}
              <span className="ml-auto font-medium tabular-nums">{formatAmount(payment.amount)}</span>
            </li>
          ))}
        </ul>
        {payments.length > LIST_PAYMENTS ? (
          <Button
            type="button"
            variant="ghost"
            className="mt-1 h-10 w-full rounded-full"
            onClick={() => setShowAll((current) => !current)}
          >
            {showAll ? "Show fewer" : `Show all ${payments.length} payments`}
          </Button>
        ) : null}
      </div>

      {otherNames.length > 0 ? (
        <p className="text-xs leading-5 break-words text-muted-foreground">
          Appears in your bank alerts as {otherNames.join(", ")}.
        </p>
      ) : null}

      {subscription.manageUrl ? (
        <Button asChild variant="outline" className="h-11 w-full rounded-xl">
          <a href={subscription.manageUrl} target="_blank" rel="noreferrer">
            Manage or cancel on {subscription.name}
            <ExternalLink className="size-4" />
          </a>
        </Button>
      ) : null}
    </>
  )
}
