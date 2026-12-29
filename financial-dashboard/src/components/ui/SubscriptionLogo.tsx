"use client"

import * as React from "react"
import Image from "next/image"
import { cn } from "@/lib/utils"

/**
 * Brand logo on a white tile, so dark and light marks both read in either theme. Logos are bundled
 * in /public/brands rather than fetched by name, which would tell a third party what you pay for.
 */
export function SubscriptionLogo({
  name,
  logo,
  size = "md",
  className,
}: {
  name: string
  logo: string | null
  size?: "sm" | "md" | "lg"
  className?: string
}) {
  const [failedLogo, setFailedLogo] = React.useState<string | null>(null)
  const frame = cn(
    "flex shrink-0 items-center justify-center overflow-hidden ring-1 ring-border/70",
    size === "sm" && "size-9 rounded-xl",
    size === "md" && "size-11 rounded-xl",
    size === "lg" && "size-14 rounded-2xl",
    className
  )

  if (!logo || failedLogo === logo) {
    return (
      <span aria-hidden className={cn(frame, "bg-primary/10 text-base font-semibold uppercase text-primary")}>
        {name.match(/[a-z0-9]/i)?.[0] ?? "?"}
      </span>
    )
  }

  return (
    <span className={cn(frame, "bg-white")}>
      <Image
        src={`/brands/${logo}.png`}
        alt=""
        width={56}
        height={56}
        unoptimized
        className="size-[72%] rounded-md object-contain"
        onError={() => setFailedLogo(logo)}
      />
    </span>
  )
}
