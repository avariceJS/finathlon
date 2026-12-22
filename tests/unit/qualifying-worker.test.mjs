import assert from 'node:assert/strict'
import test from 'node:test'
import { startQualifyingWorker } from '../../server/qualifying-worker.mjs'

test('qualifying worker drains full batches and cancels outstanding requests at shutdown', async (t) => {
  const calls = []
  const pending = Promise.withResolvers()
  const stop = startQualifyingWorker({
    url: 'https://example.supabase.co',
    key: 'test-key',
    fetchRequest: async (url, options) => {
      calls.push({ url, options })
      if (calls.length === 1) return Response.json(100)
      pending.resolve(options.signal)
      return new Promise((_, reject) => {
        options.signal.addEventListener('abort', () =>
          reject(options.signal.reason),
        )
      })
    },
  })
  t.after(stop)
  const signal = await pending.promise
  assert.equal(calls.length, 2)
  for (const { url, options } of calls) {
    assert.equal(
      url.href,
      'https://example.supabase.co/rest/v1/rpc/close_expired_qualifying_tests',
    )
    assert.equal(options.method, 'POST')
    assert.equal(options.redirect, 'error')
    assert.equal(options.headers.authorization, 'Bearer test-key')
    assert.equal(options.headers.apikey, 'test-key')
    assert.equal(options.body, '{}')
  }
  stop()
  assert.equal(signal.aborted, true)
})
