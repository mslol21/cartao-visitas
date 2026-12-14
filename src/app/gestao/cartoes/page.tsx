import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getNeonSql } from '@/utils/neon/db'
import { hasMasterSession } from './session'
import { requestCode, confirmCode, logout } from './login-actions'
import { NewCard } from './new-card'
import { professionsMap } from '@/config/professions'
import { Editor } from './editor'
import { fields, colorLabels, type Card } from './fields'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export const dynamic = 'force-dynamic'
export const metadata = {title:'Gestão dos cartões', robots:{index:false,follow:false}}

export default async function Cards({searchParams}:{searchParams:Promise<{perfil?:string;q?:string;codigo?:string;erro?:string}>}) {
  const {perfil,q,codigo,erro} = await searchParams
  if (!await hasMasterSession()) return <main className="max-w-md mx-auto px-5 py-20 space-y-6">
    <h1 className="text-3xl font-semibold">Acesso master</h1>
    <form action={codigo?confirmCode:requestCode} className="space-y-4">
      {codigo ? <label>Código recebido por e-mail<Input name="codigo" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required/></label>
        : <label>E-mail do administrador<Input name="email" type="email" autoComplete="email" required/></label>}
      <Button>{codigo?'Entrar':'Receber código'}</Button>
    </form>
    {erro && <p role="alert">{erro==='envio'?'Não foi possível enviar o código. Tente novamente.':'Código inválido ou expirado.'}</p>}
    {codigo && <Link className="underline" href="/gestao/cartoes">Pedir outro código</Link>}
  </main>
  const sql = getNeonSql()
  let card: Card | undefined
  if (perfil) {
    if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(perfil)) notFound()
    const rows = await sql.query("SELECT id, updated_at::text AS version, custom_links, has_physical_location, business_hours, diferenciais, servicos, services, custom_fields as extras, custom_fields->>'imagem_fundo' AS cover, custom_fields->'portfolio_images' AS portfolio, " + fields.join(', ') + ' FROM public.profiles WHERE id=$1::uuid',[perfil])
    card = rows[0] as Card | undefined
    if (!card) notFound()
    const raw = rows[0]
    const services = raw.servicos?.length ? raw.servicos : raw.services
    card.servicos = (Array.isArray(services)?services:[]).map(item => typeof item==='string' ? {nome:item} : {
      nome:item.nome || item.name || '', descricao:item.descricao || item.description || '', preco:item.preco || item.price || '',
      imagem:item.imagem || item.image || '', duracao:item.duracao || '',
    })
    card.diferenciais = card.diferenciais || []
    card.business_hours = card.business_hours || {}
    const keys = new Set(['chave_pix','portfolio_video_url',...Object.keys(colorLabels),...Object.values(professionsMap).flatMap(c=>c.customFields.map(f=>f.name))])
    card.extras = Object.fromEntries(Object.entries(card.extras || {}).filter(([key])=>keys.has(key) && key!=='portfolio_images'))
    const stored: unknown = card.portfolio
    card.portfolio = (Array.isArray(stored) ? stored : typeof stored === 'string' ? stored.split(/[,;]/) : [])
      .filter((url): url is string => typeof url === 'string' && Boolean(url.trim()))
  }
  const term = typeof q==='string'?q.trim().slice(0,150):''
  const rows = card?[]:await sql`SELECT id, username, coalesce(nullif(business_name,''),nullif(name,''),username,'Sem nome') AS title FROM public.profiles
    WHERE strpos(lower(concat_ws(' ',business_name,name,username)),lower(${term})) > 0 ORDER BY title,id`
  return <main className="mx-auto max-w-3xl space-y-6 px-5 py-10">
    <header className="flex items-center justify-between gap-3"><h1 className="text-3xl font-semibold">{card?card.business_name || card.username || 'Editar cartão':'Gestão dos cartões'}</h1><form action={logout}><Button variant="outline">Sair</Button></form></header>
    {card ? <><nav className="flex gap-6"><Link className="underline" href="/gestao/cartoes">Todos os perfis</Link>
      {card.username && <Link className="underline" href={'/'+encodeURIComponent(card.username)} target="_blank">Ver cartão público</Link>}</nav><Editor key={card.id} card={card}/></>
      : <><NewCard/><form className="flex gap-2"><Input name="q" aria-label="Buscar por nome ou endereço do perfil" defaultValue={term} placeholder="Buscar por nome ou perfil"/><Button>Buscar</Button></form>
      <ul className="divide-y">{rows.map(row=><li key={row.id} className="py-3"><Link className="flex flex-wrap justify-between gap-2 py-4" href={'/gestao/cartoes?perfil='+row.id}><strong>{row.title}</strong><span>{row.username?'/'+row.username:'Sem endereço público'}</span></Link><div className="flex flex-wrap gap-4 text-sm underline"><Link href={'/gestao/cartoes?perfil='+row.id+'#links'}>Gerenciar links</Link>{row.username && <Link target="_blank" href={'/'+encodeURIComponent(row.username)}>Ver cartão</Link>}</div></li>)}</ul>
      {!rows.length && <p>Nenhum perfil encontrado.</p>}</>}
  </main>
}
