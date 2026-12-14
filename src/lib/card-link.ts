export function completeLink(input:string) {
  if (typeof input !== 'string') return ''
  const value=input.trim()
  if (!value) return ''
  const candidate=/^[a-z][a-z0-9+.-]*:/i.test(value)?value:'https://'+value
  try {
    const url=new URL(candidate)
    return ['https:','http:'].includes(url.protocol) && url.hostname ? url.href : ''
  } catch {return ''}
}
