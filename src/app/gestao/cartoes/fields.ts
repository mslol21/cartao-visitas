export const labels = {
  business_name: 'Nome do negócio', subtitle: 'Apresentação', photo_url: 'URL da foto ou logo',
  whatsapp: 'WhatsApp com DDD', instagram: 'Instagram', facebook: 'Facebook', linkedin: 'LinkedIn',
  tiktok: 'TikTok', youtube: 'YouTube', twitter: 'X / Twitter', website: 'Site', cta_text: 'Texto do botão de contato',
} as const
export type Field = keyof typeof labels
export const fields = Object.keys(labels) as Field[]
export type CardLink = { title: string; url: string }
export type Card = Record<Field, string | null> & {
  cover: string | null; portfolio: string[];
  id: string; username: string | null; version: string | null; custom_links: CardLink[] | null
}
