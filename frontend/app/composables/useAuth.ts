interface User {
  name: string
  avatarUrl?: string
}

// Who is logged in. The login itself happens in the backend, which keeps the tokens in cookies;
// "credentials: include" makes the browser send these cookies along.
export function useAuth() {
  const { apiBase } = useRuntimeConfig().public
  const api = $fetch.create({ baseURL: apiBase, credentials: 'include' })
  const user = useState<User | null>('user', () => null)

  // The browser has to go there itself, because the backend sends it on to Google.
  const loginUrl = `${apiBase}/auth/login`

  async function load() {
    try {
      user.value = await api<User>('/auth/me')
    }
    catch (error) {
      if ((error as { statusCode?: number }).statusCode !== 401) throw error
      user.value = null
    }
  }

  async function logout() {
    await api('/auth/logout', { method: 'POST' })
    user.value = null
  }

  return { user: readonly(user), loginUrl, load, logout }
}
