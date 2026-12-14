const reserved = new Set(['admin','api','auth','dashboard','gestao','login','management','massami','pricing','servicos','signup','solucoes','streetup','images','icons','_next'])
export function suggestSlug(name:string) {
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,64)
}
export function validSlug(slug:string) {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length <= 64 && !reserved.has(slug)
}
