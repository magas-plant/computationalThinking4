import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { auth } from './auth.js'
import { boards } from './boards.js'
import { FRONTEND_URL, PORT } from './config.js'
import { objects } from './objects.js'

const app = new Hono()

// The frontend runs on another port, so the browser needs permission to call this API
// and to send the login cookies along (credentials).
app.use('*', cors({ origin: FRONTEND_URL, credentials: true }))

app.get('/', c => c.json({ status: 'ok' }))
app.route('/auth', auth)
app.route('/boards', boards)
app.route('/objects', objects)

serve({ fetch: app.fetch, port: PORT }, info => {
  console.log(`Backend running on http://localhost:${info.port}`)
})
