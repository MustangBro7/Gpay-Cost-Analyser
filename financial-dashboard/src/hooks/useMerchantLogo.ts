"use client"

import * as React from "react"
import { useAuthedFetch } from "@/lib/useAuthedFetch"

// Shared by every place a subscription appears, and kept for the visit so revisits don't refetch.
const logoCache = new Map<string, Promise<string | null>>()

/** Loads a logo our API found for a merchant with no bundled one. Null while loading or if none. */
export function useMerchantLogo(subscriptionId: string, enabled: boolean): string | null {
  const [result, setResult] = React.useState<{ id: string; url: string | null } | null>(null)
  const authedFetch = useAuthedFetch()

  React.useEffect(() => {
    if (!enabled) return

    let cancelled = false
    let request = logoCache.get(subscriptionId)
    if (!request) {
      request = (async () => {
        const response = await authedFetch(`${process.env.NEXT_PUBLIC_API_URL}/subscriptions/logo`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: subscriptionId }),
        })
        if (!response.ok) throw new Error(`Failed to fetch logo: ${response.status}`)
        return response.status === 204 ? null : URL.createObjectURL(await response.blob())
      })()
      logoCache.set(subscriptionId, request)
      // The initial is a fine fallback, so a failure only needs to be retryable.
      request.catch(() => logoCache.delete(subscriptionId))
    }
    request.then(
      (url) => {
        if (!cancelled) setResult({ id: subscriptionId, url })
      },
      () => {}
    )

    return () => {
      cancelled = true
    }
  }, [authedFetch, enabled, subscriptionId])

  return enabled && result?.id === subscriptionId ? result.url : null
}
