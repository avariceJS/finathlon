import { fileURLToPath } from 'node:url'
import { createSiteServer } from './admin-api.mjs'
import { startQualifyingWorker } from './qualifying-worker.mjs'

const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const server = createSiteServer(dist)
server.listen(Number(process.env.PORT ?? 3000), '0.0.0.0', () => {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (url && key) {
    server.once('close', startQualifyingWorker({ url, key }))
  } else {
    console.warn(
      'Qualifying test worker requires a Supabase URL and SUPABASE_SERVICE_ROLE_KEY',
    )
  }
})
