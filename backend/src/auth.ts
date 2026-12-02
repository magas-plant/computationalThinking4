import type { Context } from 'hono'
import type { Session, User } from '@supabase/supabase-js'
import { createClient } from '@supabase/supabase-js'
import { Hono } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { BACKEND_URL, FRONTEND_URL } from './config.js'
import { saveProfile } from './storage.js'

// REST routes for logging in with Google. The tokens live in cookies that only the backend
// sets and reads (httpOnly); the frontend never sees them and never talks to Supabase.
export const auth = new Hono()

const ACCESS_COOKIE = 'access_token'
const REFRESH_COOKIE = 'refresh_token'
const VERIFIER_COOKIE = 'login_verifier'

const COOKIE = { httpOnly: true, sameSite: 'Lax', path: '/' } as const
const TEN_MINUTES = 60 * 10
const THIRTY_DAYS = 60 * 60 * 24 * 30

// Where the Supabase client keeps the verifier: a secret created at login and needed again in the
// callback. It proves that both requests come from the same browser.
const STORAGE_KEY = 'auth'
const VERIFIER_KEY = `${STORAGE_KEY}-code-verifier`

// Every request gets its own client, because a client remembers who logged in on it.
// The client in storage.ts must not be used here: it would act as that user afterwards.
function createAuthClient(store = new Map<string, string>()) {
  const storage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  }
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { flowType: 'pkce', storage, storageKey: STORAGE_KEY, autoRefreshToken: false, detectSessionInUrl: false },
  }).auth
}

function setSessionCookies(c: Context, session: Session) {
  setCookie(c, ACCESS_COOKIE, session.access_token, { ...COOKIE, maxAge: session.expires_in })
  setCookie(c, REFRESH_COOKIE, session.refresh_token, { ...COOKIE, maxAge: THIRTY_DAYS })
}

// Returns undefined if nobody is logged in. The access token only lasts an hour;
// after that the refresh token gets a new one.
export async function currentUser(c: Context): Promise<User | undefined> {
  const accessToken = getCookie(c, ACCESS_COOKIE)
  if (accessToken) {
    const { data } = await createAuthClient().getUser(accessToken)
    if (data.user) return data.user
  }

  const refreshToken = getCookie(c, REFRESH_COOKIE)
  if (!refreshToken) return undefined
  const { data } = await createAuthClient().refreshSession({ refresh_token: refreshToken })
  if (!data.session) return undefined
  setSessionCookies(c, data.session)
  return data.session.user
}

// What Google told Supabase about the user.
function toProfile(user: User) {
  const { full_name, avatar_url } = user.user_metadata
  return { id: user.id, email: user.email!, name: full_name ?? user.email!, avatarUrl: avatar_url }
}

// Sends the browser to Google.
auth.get('/login', async (c) => {
  const store = new Map<string, string>()
  const { data, error } = await createAuthClient(store).signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${BACKEND_URL}/auth/callback` },
  })
  if (error) throw error
  setCookie(c, VERIFIER_COOKIE, store.get(VERIFIER_KEY)!, { ...COOKIE, maxAge: TEN_MINUTES })
  return c.redirect(data.url)
})

// Google sends the browser back here with a code, which is exchanged for the tokens.
// The profile is saved before the cookies are set, because boards can only belong to a saved profile.
// Without a code the user canceled the login.
auth.get('/callback', async (c) => {
  const code = c.req.query('code')
  const verifier = getCookie(c, VERIFIER_COOKIE)
  deleteCookie(c, VERIFIER_COOKIE, COOKIE)
  if (code && verifier) {
    const client = createAuthClient(new Map([[VERIFIER_KEY, verifier]]))
    const { data, error } = await client.exchangeCodeForSession(code)
    if (error) console.error('Login failed:', error.message)
    else {
      await saveProfile(toProfile(data.user))
      setSessionCookies(c, data.session)
    }
  }
  return c.redirect(FRONTEND_URL)
})

auth.get('/me', async (c) => {
  const user = await currentUser(c)
  if (!user) return c.json({ error: 'Not logged in' }, 401)
  const { name, avatarUrl } = toProfile(user)
  return c.json({ name, avatarUrl })
})

// A POST, so that no link or image on another website can log the user out.
auth.post('/logout', async (c) => {
  const accessToken = getCookie(c, ACCESS_COOKIE)
  if (accessToken) await createAuthClient().admin.signOut(accessToken, 'local')
  deleteCookie(c, ACCESS_COOKIE, COOKIE)
  deleteCookie(c, REFRESH_COOKIE, COOKIE)
  return c.body(null, 204)
})
