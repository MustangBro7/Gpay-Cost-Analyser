import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getMerchantLogo, parseMerchantDomain } from '../src/services/merchant-logos.ts'

const reply = (kind: string, domain: unknown) => JSON.stringify({ kind, domain })

test('accepts only plain company domains', () => {
  assert.equal(parseMerchantDomain(reply('company', 'https://www.Linear.app/')), 'linear.app')
  assert.equal(parseMerchantDomain('```json\n' + reply('company', 'bbc.co.uk') + '\n```'), 'bbc.co.uk')
  for (const bad of ['localhost', '127.0.0.1', 'a.com&url=x', 'a.com:80', 'a b.com', '', null]) {
    assert.equal(parseMerchantDomain(reply('company', bad)), null)
  }
  assert.equal(parseMerchantDomain(reply('person', 'asha.com')), null)
  assert.equal(parseMerchantDomain('no idea'), null)
})

function fakeEnv(answer: string) {
  const store = new Map<string, { bytes: ArrayBuffer; type: string }>()
  const calls = { ai: 0 }
  const env = {
    AI: { run: async () => { calls.ai += 1; return { response: answer } } },
    TRANSACTIONS_BUCKET: {
      get: async (key: string) => {
        const hit = store.get(key)
        return hit && { size: hit.bytes.byteLength, uploaded: new Date(), httpMetadata: { contentType: hit.type }, arrayBuffer: async () => hit.bytes }
      },
      put: async (key: string, body: ArrayBuffer | string, options: { httpMetadata: { contentType: string } }) => {
        store.set(key, { bytes: typeof body === 'string' ? new ArrayBuffer(0) : body, type: options.httpMetadata.contentType })
      },
    },
  }
  return { env: env as never, calls, store }
}

test('caches hits and misses, never looks up people, and does not cache outages', async (t) => {
  const fetched = t.mock.method(globalThis, 'fetch', async () => new Response(new Uint8Array([1, 2]), { headers: { 'content-type': 'image/png' } }))

  const hit = fakeEnv(reply('company', 'linear.app'))
  assert.equal((await getMerchantLogo(hit.env, 'LINEAR'))?.contentType, 'image/png')
  assert.equal((await getMerchantLogo(hit.env, 'Linear'))?.body.byteLength, 2)
  assert.deepEqual([hit.calls.ai, fetched.mock.callCount()], [1, 1])

  const person = fakeEnv(reply('person', null))
  assert.equal(await getMerchantLogo(person.env, 'Asha Example'), null)
  assert.equal(await getMerchantLogo(person.env, 'Asha Example'), null)
  assert.deepEqual([person.calls.ai, fetched.mock.callCount()], [1, 1])

  fetched.mock.mockImplementation(async () => new Response(null, { status: 503 }))
  const outage = fakeEnv(reply('company', 'linear.app'))
  await assert.rejects(getMerchantLogo(outage.env, 'Linear'))
  assert.equal(outage.store.size, 0)
})
