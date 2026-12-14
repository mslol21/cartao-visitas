'use client'
import { getProfessionConfig, professionsMap } from '@/config/professions'
import { Input } from '@/components/ui/input'
import { colorLabels, days, labels, type Card, type Field, type Extra } from './fields'

type Props = {card:Card; change:(patch:Partial<Card>)=>void}
const options:Partial<Record<Field,string[]>> = {
  theme_style:['standard','oled','glass','minimalist'],font_family:['Inter','Outfit','Playfair Display','Sora','Plus Jakarta Sans','Bento'],
  photo_filter:['none','bw','vintage','vivid','golden','cold','dramatic'],photo_border_effect:['none','glow','rainbow','pulse','shimmer','spin'],
}
const groups:{name:string;keys:Field[]}[]=[
  {name:'Identidade',keys:['business_name','username','name','profession','subtitle','tagline','expert_area','bio_profissional']},
  {name:'Contato e redes sociais',keys:['whatsapp','whatsapp_message','cta_text','website','instagram','facebook','linkedin','tiktok','youtube','twitter']},
  {name:'Local e atendimento',keys:['city','endereco_completo','area_atendimento','tipo_atendimento','horario_funcionamento']},
  {name:'Aparência e busca',keys:['theme_color','theme_style','font_family','photo_filter','photo_border_effect','avatar_frame','background_video_url','seo_title','seo_description']},
]
export function ProfileOptions({card,change}:Props) {
  const putExtra=(key:string,value:Extra)=>change({extras:{...card.extras,[key]:value}})
  return <section id="perfil" className="scroll-mt-6 space-y-3">
    {groups.map(({name,keys},i)=><details key={name} open={i===0} className="rounded-xl border bg-card p-4">
      <summary className="cursor-pointer font-semibold">{name}</summary>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">{keys.map(key=><label key={key} className="text-sm">{labels[key]}
        {key==='profession' || options[key] ? <select className="block w-full rounded-lg border bg-background p-2" value={card[key] || ''} onChange={e=>change({[key]:e.target.value})}>
          <option value="">Selecionar</option>{key==='profession'?Object.values(professionsMap).map(p=><option key={p.id} value={p.id}>{p.label}</option>):options[key]?.map(v=><option key={v}>{v}</option>)}
        </select> : ['bio_profissional','subtitle','seo_description','whatsapp_message'].includes(key)?
        <textarea className="block w-full rounded-lg border bg-background p-2" value={card[key] || ''} onChange={e=>change({[key]:e.target.value})}/> :
        <Input type={key==='theme_color'?'color':'text'} value={card[key] || (key==='theme_color'?'#3b82f6':'')} onChange={e=>change({[key]:e.target.value})}/>}
      </label>)}</div>
      {i===0 && <label className="mt-4 block text-sm">Diferenciais (um por linha)<textarea className="block w-full rounded-lg border bg-background p-2" value={card.diferenciais.join('\n')} onChange={e=>change({diferenciais:e.target.value.split('\n')})}/></label>}
      {i===1 && <label className="mt-4 block text-sm">Chave Pix<Input value={String(card.extras.chave_pix || '')} onChange={e=>putExtra('chave_pix',e.target.value)}/></label>}
      {i===2 && <div className="mt-4 space-y-3"><label><input type="checkbox" checked={!!card.has_physical_location} onChange={e=>change({has_physical_location:e.target.checked})}/> Atende em endereço físico</label>
        <div className="grid gap-2 sm:grid-cols-2">{days.map(day=><label key={day}>{day}<Input placeholder="09h às 18h" value={card.business_hours[day] || ''} onChange={e=>change({business_hours:{...card.business_hours,[day]:e.target.value}})}/></label>)}</div></div>}
      {i===3 && <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">{Object.entries(colorLabels).map(([key,label])=><label key={key} className="text-sm">{label}<Input type="color" value={String(card.extras[key] || '#111827')} onChange={e=>putExtra(key,e.target.value)}/></label>)}</div>}
    </details>)}
    {getProfessionConfig(card.profession).customFields.length>0 && <details className="rounded-xl border p-4"><summary className="cursor-pointer font-semibold">Campos da profissão</summary>
      <div className="mt-4 grid gap-3">{getProfessionConfig(card.profession).customFields.filter(f=>!['portfolio_images','imagem_fundo'].includes(f.name)).map(f=><label key={f.name} className="text-sm">{f.label}
        {f.type==='boolean'?<input className="ml-2" type="checkbox" checked={card.extras[f.name]===true} onChange={e=>putExtra(f.name,e.target.checked)}/>:
        <Input placeholder={f.placeholder} value={Array.isArray(card.extras[f.name])?(card.extras[f.name] as string[]).join(','):String(card.extras[f.name] || '')}
          onChange={e=>putExtra(f.name,f.type==='array'?e.target.value.split(','):e.target.value)}/>}</label>)}</div></details>}
  </section>
}
