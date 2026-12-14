// Resize before submitting so camera photos fit within the hosting request limit.
export async function preparePhoto(file: File, logo: boolean) {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type)) throw new Error('Escolha uma imagem JPG, PNG ou WebP.')
  const bitmap = await createImageBitmap(file)
  try {
    const scale = Math.min(1, (logo ? 800 : 1600) / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('O navegador não conseguiu preparar a foto.')
    context.drawImage(bitmap,0,0,canvas.width,canvas.height)
    return await new Promise<Blob>((resolve,reject) => canvas.toBlob(blob =>
      blob ? resolve(blob) : reject(new Error('Não foi possível abrir a foto.')), 'image/webp', 0.84))
  } finally { bitmap.close() }
}
