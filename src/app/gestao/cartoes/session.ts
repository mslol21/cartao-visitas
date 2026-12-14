import 'server-only'
import { cookies, headers } from 'next/headers'

const sessionCookie = '__Host-konnexy-master'
const providerCookie = '__Secure-neon-auth.session_token'

export function masterEmail() {
  const email = process.env.KONNEXY_MASTER_EMAIL?.trim().toLowerCase()
  if (!email) throw new Error('O acesso master precisa ser configurado.')
  return email
}

export async function authRequest(path: string, body?: object, token?: string) {
  const base = process.env.KONNEXY_MASTER_AUTH_URL
  if (!base) throw new Error('O provedor de autenticação precisa ser configurado.')
  const incoming = await headers()
  const origin = incoming.get('origin') || ('https://' + incoming.get('host'))
  return fetch(base.replace(/\/$/, '') + path, {
    method: body ? 'POST' : 'GET', cache: 'no-store', redirect: 'error',
    headers: {
      Origin: origin, 'Content-Type': 'application/json', 'x-neon-auth-proxy': 'nextjs',
      ...(token ? { Cookie: providerCookie + '=' + token } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
}

async function authorized(token: string) {
  const response = await authRequest('/get-session', undefined, token)
  if (!response.ok) return false
  const session = await response.json()
  return Boolean(session?.session?.id && session.user?.emailVerified === true &&
    session.user.email.toLowerCase() === masterEmail())
}

export async function hasMasterSession() {
  const token = (await cookies()).get(sessionCookie)?.value
  return Boolean(token && await authorized(token))
}

export async function acceptSession(response: Response) {
  const prefix = providerCookie + '='
  const cookie = response.headers.getSetCookie().find(value => value.startsWith(prefix))
  const token = cookie?.split(';')[0].slice(prefix.length)
  if (!token || !await authorized(token)) return false
  ;(await cookies()).set(sessionCookie, token, {
    httpOnly: true, secure: true, sameSite: 'strict', path: '/', maxAge: 8 * 60 * 60,
  })
  return true
}

export async function clearSession() {
  const jar = await cookies()
  const token = jar.get(sessionCookie)?.value
  jar.delete(sessionCookie)
  if (token) await authRequest('/sign-out', {}, token)
}
