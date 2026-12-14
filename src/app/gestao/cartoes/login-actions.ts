'use server'
import { redirect } from 'next/navigation'
import { acceptSession, authRequest, clearSession, masterEmail } from './session'

export async function requestCode(form: FormData) {
  const email = String(form.get('email') || '').trim().toLowerCase()
  if (email === masterEmail()) {
    const result = await authRequest('/email-otp/send-verification-otp', { email, type: 'sign-in' })
    if (!result.ok) redirect('/gestao/cartoes?erro=envio')
  }
  redirect('/gestao/cartoes?codigo=1')
}

export async function confirmCode(form: FormData) {
  const otp = String(form.get('codigo') || '').trim()
  if (/^\d{6}$/.test(otp)) {
    const response = await authRequest('/sign-in/email-otp', { email: masterEmail(), otp })
    if (response.ok && await acceptSession(response)) redirect('/gestao/cartoes')
  }
  redirect('/gestao/cartoes?codigo=1&erro=codigo')
}

export async function logout() {
  await clearSession()
  redirect('/gestao/cartoes')
}
