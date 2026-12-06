import { fileURLToPath } from 'node:url'
import { createSiteServer } from './admin-api.mjs'

const dist = fileURLToPath(new URL('../dist/', import.meta.url))
createSiteServer(dist).listen(Number(process.env.PORT ?? 3000), '0.0.0.0')
