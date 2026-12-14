export const labels = {
  username: 'Endereço público do cartão', name:'Nome do profissional', profession:'Profissão', tagline:'Frase de destaque',
  expert_area:'Especialidade', bio_profissional:'Biografia', area_atendimento:'Área de atendimento',
  tipo_atendimento:'Tipo de atendimento', horario_funcionamento:'Horário de atendimento', endereco_completo:'Endereço completo',
  city:'Cidade', whatsapp_message:'Mensagem inicial do WhatsApp', seo_title:'Título para buscas', seo_description:'Descrição para buscas',
  theme_color:'Cor principal', theme_style:'Estilo do cartão', font_family:'Fonte', background_video_url:'URL do vídeo de capa',
  photo_filter:'Filtro da foto', photo_border_effect:'Efeito da borda', avatar_frame:'Moldura do avatar',
  business_name: 'Nome do negócio', subtitle: 'Apresentação', photo_url: 'URL da foto ou logo',
  whatsapp: 'WhatsApp com DDD', instagram: 'Instagram', facebook: 'Facebook', linkedin: 'LinkedIn',
  tiktok: 'TikTok', youtube: 'YouTube', twitter: 'X / Twitter', website: 'Site', cta_text: 'Texto do botão de contato',
} as const
export type Field = keyof typeof labels
export const fields = Object.keys(labels) as Field[]
export type CardLink = { title: string; url: string }
export type Service = {nome:string;descricao?:string;preco?:string;duracao?:string;imagem?:string}
export type Extra = string | string[] | boolean
export type Card = Record<Field, string | null> & {
  business_hours: Record<string,string>; has_physical_location:boolean;
  servicos:Service[]; diferenciais:string[]; extras:Record<string,Extra>;
  cover: string | null; portfolio: string[];
  id: string; username: string | null; version: string | null; custom_links: CardLink[] | null
}

export const colorLabels = {
  cor_fundo:'Fundo',cor_texto:'Texto',cor_botoes:'Botões',cor_texto_botoes:'Texto dos botões',
  cor_bio_fundo:'Fundo da apresentação',cor_bio_texto:'Texto da apresentação',
  cor_servicos_fundo:'Fundo dos serviços',cor_servicos_texto:'Texto dos serviços',
  cor_diferenciais_fundo:'Fundo dos diferenciais',cor_diferenciais_texto:'Texto dos diferenciais',
  cor_info_fundo:'Fundo das informações',cor_info_texto:'Texto das informações',
  cor_qr_fundo:'Fundo do QR',cor_qr_pontos:'Pontos do QR',cor_qr_cantos_quadrado:'Cantos do QR',cor_qr_cantos_ponto:'Centro dos cantos do QR',
}
export const days=['Segunda','Terça','Quarta','Quinta','Sexta','Sábado','Dom']
