'use server'
import { revalidatePath } from 'next/cache'
import sharp from 'sharp'
import { z } from 'zod'
import { getNeonSql } from '@/utils/neon/db'
import { hasMasterSession } from './session'
import { professionsMap } from '@/config/professions'
import { validSlug } from './slug'
import { fields, days, colorLabels } from './fields'

const web = z.string().url().regex(/^https?:\/\//i)
const imageUrl = z.union([web.max(2048), z.string().max(2048).regex(/^\/(?!\/)[\w./%-]+$/)])
export async function createCard(name: string, slug: string) {
  if (!await hasMasterSession()) return {error:'Entre novamente como master.'}
  if (typeof name !== 'string' || !name.trim() || name.length>200 || typeof slug !== 'string' || !validSlug(slug)) {
    return {error:'Informe o nome e um endereço disponível com letras minúsculas, números ou hífens.'}
  }
  const sql=getNeonSql()
  // Legacy schema requires a unique owner UUID. This internal ID creates no login.
  const [card]=await sql`INSERT INTO public.profiles(user_id,business_name,username)
    SELECT gen_random_uuid(), ${name.trim()}, ${slug} WHERE NOT EXISTS
    (SELECT 1 FROM public.profiles WHERE lower(username)=${slug})
    ON CONFLICT (username) DO NOTHING RETURNING id`
  if (!card) return {error:'Esse endereço já está em uso. Escolha outro.'}
  revalidatePath('/gestao/cartoes');revalidatePath('/'+slug)
  return {id:String(card.id)}
}
const customKeys = new Set(Object.values(professionsMap).flatMap(config=>config.customFields.map(field=>field.name)))
const editableExtra = (key:string) => customKeys.has(key) && !['portfolio_images','imagem_fundo'].includes(key) || Object.prototype.hasOwnProperty.call(colorLabels,key) || key==='chave_pix' || key==='portfolio_video_url'
const changes = z.object({
  id: z.string().uuid(), version: z.string().max(60).nullable(),
  values: z.record(z.string().trim().max(2048)),
  services:z.array(z.object({nome:z.string().trim().min(1).max(200),descricao:z.string().max(5000).optional(),preco:z.string().max(150).optional(),duracao:z.string().max(150).optional(),imagem:z.union([imageUrl,z.literal('')]).optional()})).max(150).optional(),
  hours:z.record(z.string().max(200)).optional(), physical:z.boolean().optional(),
  badges:z.array(z.string().trim().min(1).max(200)).max(100).optional(),
  extras:z.record(z.union([z.string().max(2048),z.boolean(),z.array(z.string().max(500)).max(100)])).optional(),
  cover: z.union([imageUrl,z.literal('')]).optional(),
  portfolio: z.array(imageUrl).max(100).optional(),
  links: z.array(z.object({ title: z.string().trim().min(1).max(200), url: web.max(2048) })).max(100).optional(),
})

export async function saveCard(input: unknown, uploads?: FormData) {
  if (!await hasMasterSession()) return { error: 'Sessão expirada. Entre novamente.' }
  const parsed = changes.safeParse(input)
  if (!parsed.success) return { error: 'Revise os campos e use links completos com https://.' }
  const {id, version, values, links} = parsed.data
  const entries = Object.entries(values)
  if (entries.some(([key]) => !fields.some(field => field === key))) return {error: 'Campo inválido.'}
  for (const [key, value] of entries) {
    if (key==='username' && !validSlug(value)) return {error:'Endereço público inválido ou reservado.'}
    if (key==='profession' && !Object.prototype.hasOwnProperty.call(professionsMap,value)) return {error:'Selecione uma profissão válida.'}
    if (key==='background_video_url' && value && !imageUrl.safeParse(value).success) return {error:'Confira a URL do vídeo.'}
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
  const {services,badges,extras} = parsed.data
  if (extras && Object.keys(extras).some(k=>!editableExtra(k))) return {error:'Opção de perfil inválida.'}
  for (const [key,value] of Object.entries(extras || {})) {
    if (/(?:_url|_link)$/.test(key) && value && (typeof value!=='string' || !web.safeParse(value).success)) return {error:'Confira o endereço do link ou vídeo.'}
  }
  if (services) {
    set.push('servicos = $'+params.push(JSON.stringify(services))+'::jsonb')
    // The public card falls back to the legacy list when servicos is empty.
    set.push("services = '[]'::jsonb")
  }
  const {hours,physical} = parsed.data
  if (hours) {
    if (Object.keys(hours).some(day=>!days.includes(day))) return {error:'Dia da semana inválido.'}
    set.push("business_hours = coalesce(business_hours,'{}'::jsonb) || $"+params.push(JSON.stringify(hours))+'::jsonb')
  }
  if (physical !== undefined) set.push('has_physical_location = $'+params.push(String(physical))+'::boolean')
  if (badges) set.push('diferenciais = ARRAY(SELECT jsonb_array_elements_text($'+params.push(JSON.stringify(badges))+'::jsonb))')
  const {cover, portfolio} = parsed.data
  const patch = {...extras, imagem_fundo:cover || (cover === '' ? null : undefined), portfolio_images:portfolio}
  if (extras || cover !== undefined || portfolio !== undefined) {
    set.push("custom_fields = coalesce(custom_fields,'{}'::jsonb) || $" + params.push(JSON.stringify(patch)) + '::jsonb')
  }
  if (!set.length) return {error: 'Nenhuma alteração para salvar.'}
  const idParam = params.push(id)
  const versionParam = params.push(version)
  const sql = getNeonSql()
  const images: {id:string; data:string}[] = []
  const references = new Set([values.photo_url, cover, ...(portfolio || []), ...(services || []).map(s=>s.imagem)])
  let bytes = 0
  for (const [key,file] of Array.from(uploads?.entries() || [])) {
    bytes += typeof file === 'string' ? 0 : file.size
    if (!z.string().uuid().safeParse(key).success || !references.has('/api/cartoes/fotos/' + key) ||
        typeof file === 'string' || bytes > 3_000_000 || images.length >= 50) return {error:'Seleção de fotos inválida ou muito grande.'}
    try {
      const source = sharp(Buffer.from(await file.arrayBuffer()), {limitInputPixels:4_000_000})
      const meta = await source.metadata()
      if (!['jpeg','png','webp'].includes(meta.format || '')) return {error:'Formato de imagem inválido.'}
      images.push({id:key, data:(await source.rotate().webp({quality:86}).toBuffer()).toString('base64')})
    } catch { return {error:'Não foi possível processar uma das fotos.'} }
  }
  const update = 'UPDATE public.profiles SET ' + set.join(', ') +
    ', updated_at=clock_timestamp() WHERE id=$' + idParam + '::uuid AND updated_at::text IS NOT DISTINCT FROM $' +
    versionParam + ' RETURNING id, username, updated_at::text AS version'
  // The version check and the image inserts succeed together, including on retries.
  const query = images.length ? 'WITH changed AS (' + update + '), inserted AS (' +
    'INSERT INTO public.card_photos(id,profile_id,content) SELECT img.id,changed.id,decode(img.data,\'base64\') ' +
    'FROM changed CROSS JOIN jsonb_to_recordset($' + params.push(JSON.stringify(images)) +
    '::jsonb) AS img(id uuid,data text) RETURNING id) SELECT username,version FROM changed' : update
  let rows
  try {
    rows = await sql.query(query, params)
  } catch(error) {
    if ((error as {code?:string}).code==='23505' && values.username) return {error:'Esse endereço já está em uso.'}
    throw error
  }
  if (!rows.length) return {error: 'O cartão mudou desde a abertura. Recarregue antes de editar novamente.'}
  if (rows[0].username) revalidatePath('/' + encodeURIComponent(rows[0].username))
  revalidatePath('/gestao/cartoes')
  return {version: String(rows[0].version)}
}
