"use client"

import * as React from "react"
import Image from "next/image"
import { useMerchantLogo } from "@/hooks/useMerchantLogo"
import { cn } from "@/lib/utils"
import type { Subscription } from "@/types/Subscription"

/**
 * Brand logo on a white tile, so dark and light marks both read in either theme. Major brands are
 * bundled in /public/brands; our API looks up the rest, so no third party sees what you pay for.
 */
export function SubscriptionLogo({
  subscription: { id, name, logo },
  size = "md",
  className,
}: {
  subscription: Pick<Subscription, "id" | "name" | "logo">
  size?: "sm" | "md" | "lg"
  className?: string
}) {
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null)
  const merchantLogo = useMerchantLogo(id, !logo)
  const src = logo ? `/brands/${logo}.png` : merchantLogo
  const frame = cn(
    "flex shrink-0 items-center justify-center overflow-hidden ring-1 ring-border/70",
    size === "sm" && "size-9 rounded-xl",
    size === "md" && "size-11 rounded-xl",
    size === "lg" && "size-14 rounded-2xl",
    className
  )

  if (!src || failedSrc === src) {
    return (
      <span aria-hidden className={cn(frame, "bg-primary/10 text-base font-semibold uppercase text-primary")}>
        {name.match(/[a-z0-9]/i)?.[0] ?? "?"}
      </span>
    )
  }

  return (
    <span className={cn(frame, "bg-white")}>
      <Image
        src={src}
        alt=""
        width={56}
        height={56}
        unoptimized
        className="size-[72%] rounded-md object-contain"
        onError={() => setFailedSrc(src)}
      />
    </span>
  )
}
