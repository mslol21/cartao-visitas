import { getNeonSql } from '@/utils/neon/db'
import { z } from 'zod'

export async function GET(_: Request, {params}: {params: Promise<{id: string}>}) {
  const {id} = await params
  if (!z.string().uuid().safeParse(id).success) return new Response(null, {status:404})
  const path = '/api/cartoes/fotos/' + id
  const sql = getNeonSql()
  const [row] = await sql`SELECT encode(f.content,'base64') AS image FROM public.card_photos f
    JOIN public.profiles p ON p.id=f.profile_id WHERE f.id=${id}::uuid
    AND (to_jsonb(p)->>'ativo')::boolean IS DISTINCT FROM false
    AND (p.photo_url=${path} OR p.custom_fields->>'imagem_fundo'=${path}
      OR p.servicos @> jsonb_build_array(jsonb_build_object('imagem',${path}::text))
      OR (p.custom_fields->'portfolio_images') ? ${path})`
  if (!row) return new Response(null, {status:404})
  return new Response(new Uint8Array(Buffer.from(row.image,'base64')), {headers:{
    'Content-Type':'image/webp','Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff',
  }})
}
