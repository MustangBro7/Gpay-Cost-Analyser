import { cn } from "@/lib/utils"
import { SubscriptionStatus } from "@/types/Subscription"

const STATUS: Record<SubscriptionStatus, { label: string; className: string }> = {
  active: {
    label: "Active",
    className: "border-emerald-500/20 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
  },
  due: {
    label: "Renewal due",
    className: "border-amber-500/20 bg-amber-500/12 text-amber-700 dark:text-amber-300",
  },
  inactive: { label: "Inactive", className: "border-border bg-muted/60 text-muted-foreground" },
  unconfirmed: { label: "Unconfirmed", className: "border-border bg-muted/60 text-muted-foreground" },
}

export function SubscriptionStatusBadge({
  status,
  className,
}: {
  status: SubscriptionStatus
  className?: string
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-xs font-medium",
        STATUS[status].className,
        className
      )}
    >
      {STATUS[status].label}
    </span>
  )
}
