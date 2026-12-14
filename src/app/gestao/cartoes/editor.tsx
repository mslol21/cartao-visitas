'use client'
import { useState } from 'react'
import { fields, labels, type Card } from './fields'
import { saveCard } from './actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function Editor({ card }: {card: Card}) {
  const [original, setOriginal] = useState(card)
  const [draft, setDraft] = useState(card)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const links = draft.custom_links || []
  function move(index: number, step: number) {
    const items = [...links]
    ;[items[index], items[index+step]] = [items[index+step], items[index]]
    setDraft({...draft, custom_links:items})
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setNotice('')
    try {
      const values = Object.fromEntries(fields.filter(key => draft[key] !== original[key]).map(key => [key, draft[key] || '']))
      const result = await saveCard({id:card.id, version:original.version, values,
        links: JSON.stringify(draft.custom_links) === JSON.stringify(original.custom_links) ? undefined : links})
      if (result.version) {
        setOriginal({...draft, version:result.version})
        setNotice('Cartão atualizado.')
      } else setNotice(result.error || 'Falha ao salvar.')
    } catch { setNotice('Não foi possível confirmar a gravação. Recarregue para conferir.') }
    finally {setSaving(false)}
  }
  return <form onSubmit={submit} className="space-y-6">
    <fieldset disabled={saving} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">{fields.map(key =>
        <label className="space-y-1 text-sm" key={key}>{labels[key]}
          <Input value={draft[key] || ''} onChange={e=>setDraft({...draft,[key]:e.target.value})} />
        </label>)}</div>
      <h2 className="text-xl font-semibold">Links personalizados</h2>
      {links.map((link,index)=><div key={index} className="grid gap-2 rounded-lg border p-3">
        <label>Título do link {index+1}<Input required value={link.title} onChange={e=>setDraft({...draft,custom_links:links.map((x,i)=>i===index?{...x,title:e.target.value}:x)})}/></label>
        <label>Destino<Input required type="url" value={link.url} onChange={e=>setDraft({...draft,custom_links:links.map((x,i)=>i===index?{...x,url:e.target.value}:x)})}/></label>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={!index} onClick={()=>move(index,-1)}>Subir</Button>
          <Button type="button" variant="outline" disabled={index===links.length-1} onClick={()=>move(index,1)}>Descer</Button>
          <Button type="button" variant="ghost" onClick={()=>setDraft({...draft,custom_links:links.filter((_,i)=>i!==index)})}>Remover</Button>
        </div>
      </div>)}
      <Button type="button" variant="outline" onClick={()=>setDraft({...draft,custom_links:[...links,{title:'',url:''}]})}>Adicionar link</Button>
    </fieldset>
    <div className="flex items-center gap-4"><Button disabled={saving}>{saving?'Salvando…':'Salvar cartão'}</Button><p role="status">{notice}</p></div>
  </form>
}
