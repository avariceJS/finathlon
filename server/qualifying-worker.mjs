const batchSize = 100

export function startQualifyingWorker({
  url,
  key,
  intervalMs = 60_000,
  fetchRequest = fetch,
  logger = console,
}) {
  const endpoint = new URL('/rest/v1/rpc/close_expired_qualifying_tests', url)
  const shutdown = new AbortController()
  let timer

  async function run() {
    try {
      // Limit each cycle so a large backlog does not keep the worker busy indefinitely.
      for (let batch = 0; batch < 10 && !shutdown.signal.aborted; batch += 1) {
        const response = await fetchRequest(endpoint, {
          method: 'POST',
          redirect: 'error',
          headers: {
            apikey: key,
            authorization: `Bearer ${key}`,
            'content-type': 'application/json',
          },
          body: '{}',
          signal: AbortSignal.any([
            shutdown.signal,
            AbortSignal.timeout(20_000),
          ]),
        })
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        const closed = await response.json()
        if (!Number.isInteger(closed) || closed < 0 || closed > batchSize) {
          throw new Error('Invalid closed attempt count')
        }
        if (closed < batchSize) break
      }
    } catch (error) {
      if (!shutdown.signal.aborted) {
        logger.error(
          'Qualifying test worker could not close expired attempts:',
          error.message,
        )
      }
    } finally {
      if (!shutdown.signal.aborted) timer = setTimeout(run, intervalMs).unref()
    }
  }

  void run()
  return () => {
    shutdown.abort()
    clearTimeout(timer)
  }
}
