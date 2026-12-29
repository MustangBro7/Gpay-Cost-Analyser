/** Model-specific knobs: GLM 5.x always reasons (low keeps it quick); smaller models skip thinking. */
export function getReasoningOptions(model: string): Record<string, unknown> {
  if (/glm-5/.test(model)) return { reasoning_effort: 'low' }
  if (/deepseek|inkling/.test(model)) return { reasoning_effort: 'none' }
  return { chat_template_kwargs: { enable_thinking: false } }
}

/** Reads the text out of a Workers AI reply, whichever response shape the model uses. */
export function extractModelText(result: unknown): string | null {
  const payload = result as {
    response?: unknown
    choices?: Array<{ message?: { content?: unknown } }>
  } | null
  const content = payload?.choices?.[0]?.message?.content ?? payload?.response
  if (typeof content === 'string') {
    return content.trim() || null
  }
  return content && typeof content === 'object' ? JSON.stringify(content) : null
}

export async function runWithTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`timed out after ${timeoutMs} ms`)), timeoutMs)
      }),
    ])
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer)
    }
  }
}
