'use server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { getNeonSql } from '@/utils/neon/db'
import { hasMasterSession } from './session'
import { fields } from './fields'

const web = z.string().url().regex(/^https?:\/\//i)
const changes = z.object({
  id: z.string().uuid(), version: z.string().max(60).nullable(),
  values: z.record(z.string().trim().max(2048)),
  links: z.array(z.object({ title: z.string().trim().min(1).max(200), url: web.max(2048) })).max(100).optional(),
})

export async function saveCard(input: unknown) {
  if (!await hasMasterSession()) return { error: 'Sessão expirada. Entre novamente.' }
  const parsed = changes.safeParse(input)
  if (!parsed.success) return { error: 'Revise os campos e use links completos com https://.' }
  const {id, version, values, links} = parsed.data
  const entries = Object.entries(values)
  if (entries.some(([key]) => !fields.some(field => field === key))) return {error: 'Campo inválido.'}
  for (const [key, value] of entries) {
    if (!value) continue
    if (key === 'photo_url' && !/^\/(?!\/)[\w./%-]+$/.test(value) && !web.safeParse(value).success) return {error: 'Informe uma URL válida para a foto.'}
    if (key === 'website' && !web.safeParse(value).success) return {error: 'Inclua https:// no endereço do site.'}
    if (key === 'whatsapp' && !/^\+?[\d ()-]+$/.test(value)) return {error: 'Confira o número do WhatsApp.'}
    if (['instagram','facebook','linkedin','youtube','twitter','tiktok'].includes(key) &&
      !web.safeParse(value).success && !/^@?[\w.-]+$/.test(value)) return {error: 'Informe o usuário ou link completo da rede social.'}
  }
  const params: (string | null)[] = entries.map(([, value]) => value || null)
  const set = entries.map(([key], i) => '"' + key + '" = $' + (i+1))
  if (links) set.push('custom_links = $' + params.push(JSON.stringify(links)) + '::jsonb')
  if (!set.length) return {error: 'Nenhuma alteração para salvar.'}
  const idParam = params.push(id)
  const versionParam = params.push(version)
  const sql = getNeonSql()
  const rows = await sql.query('UPDATE public.profiles SET ' + set.join(', ') +
    ', updated_at=clock_timestamp() WHERE id=$' + idParam + '::uuid AND updated_at::text IS NOT DISTINCT FROM $' +
    versionParam + ' RETURNING username, updated_at::text AS version', params)
  if (!rows.length) return {error: 'O cartão mudou desde a abertura. Recarregue antes de editar novamente.'}
  if (rows[0].username) revalidatePath('/' + encodeURIComponent(rows[0].username))
  revalidatePath('/gestao/cartoes')
  return {version: String(rows[0].version)}
}
