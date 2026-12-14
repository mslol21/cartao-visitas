'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createCard } from './actions'
import { suggestSlug } from './slug'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function NewCard() {
  const [name,setName] = useState('')
  const [custom,setCustom] = useState<string|null>(null)
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const router = useRouter()
  const slug = custom ?? suggestSlug(name)
  return <details className="rounded-xl border bg-card p-4">
    <summary className="cursor-pointer font-semibold">＋ Cadastrar novo cartão</summary>
    <form className="mt-4 grid gap-3" onSubmit={async e=>{
      e.preventDefault()
      if(busy) return
      setBusy(true);setError('')
      try {
        const result=await createCard(name,slug)
        if(result.id) { router.push('/gestao/cartoes?perfil='+result.id); return }
        setError(result.error || 'Não foi possível criar o cartão.')
      } catch {setError('Confira a lista de cartões antes de tentar novamente.')}
      setBusy(false)
    }}>
      <label>Nome do negócio<Input autoComplete="organization" required maxLength={200} value={name} onChange={e=>setName(e.target.value)}/></label>
      <label>Endereço público<Input required maxLength={64} value={slug} onChange={e=>setCustom(e.target.value.toLowerCase())}/></label>
      <p className="text-sm text-muted-foreground">konnexy.com.br/{slug}</p>
      <Button disabled={busy}>{busy?'Criando…':'Criar cartão e editar'}</Button>
      {error && <p role="alert">{error}</p>}
    </form>
  </details>
}
