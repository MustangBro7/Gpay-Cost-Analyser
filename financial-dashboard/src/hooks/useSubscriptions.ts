"use client"

import * as React from "react"
import { useAuthedFetch } from "@/lib/useAuthedFetch"
import { SubscriptionsResponse } from "@/types/Subscription"

/**
 * Loads subscriptions the first time `enabled` turns true and refreshes them on later visits,
 * keeping the previous result on screen meanwhile.
 */
export function useSubscriptions(enabled: boolean) {
  const [data, setData] = React.useState<SubscriptionsResponse | null>(null)
  const [hasError, setHasError] = React.useState(false)
  const [attempt, setAttempt] = React.useState(0)
  const authedFetch = useAuthedFetch()
  const apiUrl = process.env.NEXT_PUBLIC_API_URL

  React.useEffect(() => {
    if (!enabled) return

    let cancelled = false
    ;(async () => {
      try {
        const response = await authedFetch(`${apiUrl}/subscriptions`)
        if (!response.ok) throw new Error(`Failed to fetch subscriptions: ${response.status}`)
        const payload = (await response.json()) as SubscriptionsResponse
        if (!cancelled) {
          setData(payload)
          setHasError(false)
        }
      } catch (error) {
        console.error("Failed to fetch subscriptions:", error)
        if (!cancelled) setHasError(true)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [apiUrl, attempt, authedFetch, enabled])

  const retry = React.useCallback(() => {
    setHasError(false)
    setAttempt((current) => current + 1)
  }, [])

  return { data, hasError, retry }
}
