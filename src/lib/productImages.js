import { PRODUCT_BUCKET, supabase } from './supabase'

export const MAX_IMAGE_MB = 5
export const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,image/avif'

/** Returns an error message, or null when the file can be uploaded. */
export const imageProblem = (file) => {
  if (!IMAGE_ACCEPT.split(',').includes(file.type)) return 'Please choose a JPG, PNG, WEBP or AVIF image'
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) return `Image must be under ${MAX_IMAGE_MB} MB`
  return null
}

export async function uploadProductImage(file) {
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '')
  const path = `products/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage
    .from(PRODUCT_BUCKET)
    .upload(path, file, { cacheControl: '31536000', upsert: false, contentType: file.type })
  if (error) throw error
  return supabase.storage.from(PRODUCT_BUCKET).getPublicUrl(path).data.publicUrl
}

const storagePathFromUrl = (url) => {
  const marker = `/storage/v1/object/public/${PRODUCT_BUCKET}/`
  const i = url?.indexOf(marker) ?? -1
  return i >= 0 ? decodeURIComponent(url.slice(i + marker.length)) : null
}

/** Deletes an uploaded photo. Photos bundled with the site (/products/...) are left alone. */
export const removeProductImage = (url) => {
  const path = storagePathFromUrl(url)
  if (path) supabase.storage.from(PRODUCT_BUCKET).remove([path]).then(() => {})
}
