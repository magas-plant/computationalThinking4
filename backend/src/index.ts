import { serve } from '@hono/node-server'
import { createNodeWebSocket } from '@hono/node-ws'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { auth, FRONTEND_URL } from './auth.js'
import { boards } from './boards.js'
import { live } from './live.js'
import { requireBoardMember, requireLogin } from './middleware.js'

const PORT = 3001

const app = new Hono()
const { injectWebSocket, upgradeWebSocket } = createNodeWebSocket({ app })

// The frontend runs on another port, so the browser needs permission to call this API.
// credentials: the browser may send the login cookies along.
app.use('*', cors({ origin: FRONTEND_URL, credentials: true }))

app.get('/', c => c.json({ status: 'ok' }))
app.route('/auth', auth)

// One place, before all board routes: without a login, nothing gets through.
app.use('/boards/*', requireLogin)

// The WebSocket for live changes. The handshake is a normal HTTP request with the cookies,
// so the same middleware checks it: only members of the board get a connection.
app.get('/boards/:id/live', requireBoardMember, upgradeWebSocket(live))
app.route('/boards', boards)

const server = serve({ fetch: app.fetch, port: PORT }, info => {
  console.log(`Backend running on http://localhost:${info.port}`)
})
injectWebSocket(server)
