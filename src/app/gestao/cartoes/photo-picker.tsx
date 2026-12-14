'use client'
import { ImagePlus } from 'lucide-react'

type Props = {label:string; multiple?:boolean; select:(files:File[])=>void}

export function PhotoPicker({label,multiple,select}:Props) {
  return <label className="relative inline-flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold hover:bg-muted focus-within:ring-2">
    <ImagePlus size={17}/>{label}
    <input type="file" aria-label={label} multiple={multiple} accept="image/jpeg,image/png,image/webp"
      className="absolute inset-0 w-full cursor-pointer opacity-0"
      onChange={e=>{const files=Array.from(e.target.files || []); e.target.value=''; if(files.length) select(files)}}/>
  </label>
}
