'use client'
import { useState, useRef, useEffect } from 'react'
import { fields, days, type Card } from './fields'
import { ProfileOptions } from './profile-options'
import { PhotoPicker } from './photo-picker'
import { preparePhoto } from './prepare-photo'
import { completeLink } from '@/lib/card-link'
import { saveCard } from './actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function Editor({ card }: {card: Card}) {
  const [original, setOriginal] = useState(card)
  const [draft, setDraft] = useState(card)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const links = draft.custom_links || []
  const [preparing,setPreparing] = useState(false)
  const pending = useRef(new Map<string,{blob:Blob; preview:string; id:string}>())
  useEffect(() => {
    const files = pending.current
    return () => { for (const item of Array.from(files.values())) URL.revokeObjectURL(item.preview) }
  }, [])
  useEffect(() => {
    const active = new Set([draft.photo_url,draft.cover,...draft.portfolio,...draft.servicos.map(s=>s.imagem)])
    for (const [url,item] of Array.from(pending.current)) if (!active.has(url)) {
      URL.revokeObjectURL(item.preview)
      pending.current.delete(url)
    }
  }, [draft])
  async function selectPhotos(kind:'photo_url'|'cover'|'portfolio'|number, files:File[]) {
    setPreparing(true)
    setNotice('')
    const added: string[] = []
    try {
      if (kind === 'portfolio' && files.length + draft.portfolio.length > 100) throw new Error('A galeria comporta até 100 fotos.')
      for (const file of files) {
        const blob = await preparePhoto(file,kind==='photo_url')
        const id = crypto.randomUUID()
        const url = '/api/cartoes/fotos/'+id
        pending.current.set(url,{id,blob,preview:URL.createObjectURL(blob)})
        added.push(url)
      }
      const active = new Set([kind==='photo_url'?added[0]:draft.photo_url,kind==='cover'?added[0]:draft.cover, ...draft.portfolio,...draft.servicos.filter((_,i)=>i!==kind).map(s=>s.imagem),...added])
      const total = Array.from(pending.current).filter(([url])=>active.has(url)).reduce((sum,[,item])=>sum+item.blob.size,0)
      if(total>3_000_000 || Array.from(pending.current.keys()).filter(url=>active.has(url)).length>50) throw new Error('Salve as fotos em lotes menores.')
      setDraft(previous=>typeof kind==='number'?{...previous,servicos:previous.servicos.map((service,i)=>i===kind?{...service,imagem:added[0]}:service)}:kind==='portfolio'?{...previous,portfolio:[...previous.portfolio,...added]}:{...previous,[kind]:added[0]})
    } catch(error) {
      for(const url of added) {
        const item = pending.current.get(url)
        if(item) URL.revokeObjectURL(item.preview)
        pending.current.delete(url)
      }
      setNotice(error instanceof Error?error.message:'Não foi possível preparar a foto.')
    } finally {setPreparing(false)}
  }
  function preview(url:string) {return pending.current.get(url)?.preview || url}
  function addLink(source?: {title:string;url:string}) {
    setDraft({...draft,custom_links:[...links, source ? {...source} : {title:'',url:''}]})
    requestAnimationFrame(()=>document.getElementById('link-title-'+links.length)?.focus())
  }
  function move(index: number, step: number) {
    const items = [...links]
    ;[items[index], items[index+step]] = [items[index+step], items[index]]
    setDraft({...draft, custom_links:items})
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (saving || preparing) return
    setSaving(true)
    setNotice('')
    try {
      const values = Object.fromEntries(fields.filter(key => draft[key] !== original[key]).map(key => [key, draft[key] || '']))
      const uploads = new FormData()
      for(const item of Array.from(pending.current.values())) uploads.append(item.id,item.blob,'foto.webp')
      const changedLinks = JSON.stringify(draft.custom_links)!==JSON.stringify(original.custom_links)
      const normalizedLinks = changedLinks ? links.map(link=>({title:link.title.trim(),url:completeLink(link.url)})) : undefined
      if(normalizedLinks?.some(link=>!link.title || !link.url)) {setNotice('Confira o título e o destino de cada link.'); return}
      const result = await saveCard({id:card.id, version:original.version, values,
        services: JSON.stringify(draft.servicos)===JSON.stringify(original.servicos)?undefined:draft.servicos,
        badges: JSON.stringify(draft.diferenciais)===JSON.stringify(original.diferenciais)?undefined:draft.diferenciais.map(s=>s.trim()).filter(Boolean),
        hours: JSON.stringify(draft.business_hours)===JSON.stringify(original.business_hours)?undefined:Object.fromEntries(days.filter(day=>draft.business_hours[day]!==original.business_hours[day]).map(day=>[day,draft.business_hours[day]])),
        physical: draft.has_physical_location===original.has_physical_location?undefined:draft.has_physical_location,
        extras: JSON.stringify(draft.extras)===JSON.stringify(original.extras)?undefined:Object.fromEntries(Object.entries(draft.extras).filter(([k,v])=>JSON.stringify(v)!==JSON.stringify(original.extras[k]))),
        cover: draft.cover === original.cover ? undefined : draft.cover || '',
        portfolio: JSON.stringify(draft.portfolio) === JSON.stringify(original.portfolio) ? undefined : draft.portfolio,
        links: normalizedLinks}, uploads)
      if (result.version) {
        for (const item of Array.from(pending.current.values())) URL.revokeObjectURL(item.preview)
        pending.current.clear()
        const saved={...draft,custom_links:normalizedLinks || draft.custom_links,version:result.version}
        setDraft(saved)
        setOriginal(saved)
        setNotice('Cartão atualizado.')
      } else setNotice(result.error || 'Falha ao salvar.')
    } catch { setNotice('Não foi possível confirmar a gravação. Recarregue para conferir.') }
    finally {setSaving(false)}
  }
  return <form onSubmit={submit} className="space-y-6">
    <nav aria-label="Seções do editor" className="flex flex-wrap gap-2">{[['links','Links e botões'],['perfil','Dados do perfil'],['fotos','Fotos'],['servicos','Serviços']].map(([id,label])=><a className="rounded-full border px-3 py-1 text-sm" key={id} href={'#'+id}>{label}</a>)}</nav>
    <fieldset disabled={saving || preparing} className="space-y-6">
      <section id="links" className="scroll-mt-6 space-y-3 rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-semibold">Links e botões</h2>
          <Button type="button" onClick={()=>addLink()}>＋ Novo link</Button></div>
      {links.map((link,index)=><div key={index} className="grid gap-2 rounded-lg border p-3">
        <label>Título do link {index+1}<Input id={'link-title-'+index} placeholder="Ex.: Pedir orçamento" required value={link.title} onChange={e=>setDraft({...draft,custom_links:links.map((x,i)=>i===index?{...x,title:e.target.value}:x)})}/></label>
        <label>Destino<Input required inputMode="url" placeholder="exemplo.com.br" value={link.url} onChange={e=>setDraft({...draft,custom_links:links.map((x,i)=>i===index?{...x,url:e.target.value}:x)})}/></label>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={!index} onClick={()=>move(index,-1)}>Subir</Button>
          <Button type="button" variant="outline" disabled={index===links.length-1} onClick={()=>move(index,1)}>Descer</Button>
          {completeLink(link.url) && <a className="self-center px-2 text-sm underline" href={completeLink(link.url)} target="_blank" rel="noopener noreferrer">Testar link</a>}
          <Button type="button" variant="outline" onClick={()=>addLink(link)}>Duplicar</Button>
          <Button type="button" variant="ghost" onClick={()=>setDraft({...draft,custom_links:links.filter((_,i)=>i!==index)})}>Remover</Button>
        </div>
      </div>)}
      {!links.length && <p className="text-sm text-muted-foreground">Este cartão ainda não tem botões personalizados.</p>}
      </section>
      <ProfileOptions card={draft} change={patch=>setDraft({...draft,...patch})}/>
      <section id="fotos" className="space-y-5 rounded-xl border bg-card p-4 sm:p-6">
        <h2 className="text-xl font-semibold">Fotos do cartão</h2>
        <div className="grid gap-6 sm:grid-cols-2">
          {(['photo_url','cover'] as const).map(key=><div className="space-y-2" key={key}>
            <h3 className="font-medium">{key==='photo_url'?'Foto ou logo':'Imagem de capa'}</h3>
            <div className={'grid place-items-center overflow-hidden border bg-muted '+(key==='photo_url'?'size-24 rounded-full':'h-24 rounded-lg')}>
              {draft[key]?<img alt={key==='photo_url'?'Logo atual':'Capa atual'} className={'size-full '+(key==='photo_url'?'object-contain':'object-cover')} src={preview(draft[key]!)}/>:<span className="text-sm">Sem foto</span>}
            </div>
            <PhotoPicker label={key==='photo_url'?'Escolher logo':'Escolher capa'} select={files=>selectPhotos(key,files)}/>
            {draft[key] && <button type="button" className="block text-sm underline" onClick={()=>setDraft({...draft,[key]:''})}>Remover</button>}
          </div>)}
        </div>
        <h3 className="font-medium">Portfólio</h3>
        {!!draft.portfolio.length && <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {draft.portfolio.map((url,i)=><div key={url+i} className="space-y-1">
            <img className="aspect-square w-full rounded-lg bg-muted object-cover" src={preview(url)} alt={'Foto '+(i+1)} loading="lazy"/>
            <button type="button" className="text-sm underline" aria-label={'Remover foto '+(i+1)} onClick={()=>setDraft({...draft,portfolio:draft.portfolio.filter((_,j)=>j!==i)})}>Remover</button>
          </div>)}
        </div>}
        <PhotoPicker label="Anexar fotos" multiple select={files=>selectPhotos('portfolio',files)}/>
        <p className="text-sm text-muted-foreground" role="status">{preparing?'Preparando fotos…':'JPG, PNG ou WebP. Use Salvar cartão para aplicar as alterações.'}</p>
        <details><summary className="cursor-pointer text-sm">Usar URL da logo</summary>
          <Input aria-label="URL da foto ou logo" value={draft.photo_url || ''} onChange={e=>setDraft({...draft,photo_url:e.target.value})}/>
        </details>
      </section>
      <section id="servicos" className="space-y-3 rounded-xl border bg-card p-4">
        <h2 className="text-xl font-semibold">Serviços e preços</h2>
        {draft.servicos.map((service,i)=><div key={i} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-2">
          {([['nome','Nome do serviço'],['preco','Preço'],['duracao','Duração'],['descricao','Descrição']] as const).map(([key,label])=><label key={key}>{label}
            <Input required={key==='nome'} value={service[key] || ''} onChange={e=>setDraft({...draft,servicos:draft.servicos.map((s,j)=>i===j?{...s,[key]:e.target.value}:s)})}/></label>)}
          {service.imagem && <img src={preview(service.imagem)} alt={service.nome} className="h-24 rounded-lg object-cover"/>}
          <PhotoPicker label="Foto do serviço" select={files=>selectPhotos(i,files)}/>
          {service.imagem && <Button variant="ghost" type="button" onClick={()=>setDraft({...draft,servicos:draft.servicos.map((s,j)=>i===j?{...s,imagem:''}:s)})}>Remover foto</Button>}
          <Button variant="ghost" type="button" onClick={()=>setDraft({...draft,servicos:draft.servicos.filter((_,j)=>j!==i)})}>Remover serviço</Button>
        </div>)}
        <Button variant="outline" type="button" onClick={()=>setDraft({...draft,servicos:[...draft.servicos,{nome:''}]})}>Adicionar serviço</Button>
      </section>
    </fieldset>
    <div className="sticky bottom-0 z-10 flex items-center gap-4 border-t bg-background py-3"><Button disabled={saving || preparing}>{saving?'Salvando…':'Salvar cartão'}</Button><p role="status">{notice}</p></div>
  </form>
}
