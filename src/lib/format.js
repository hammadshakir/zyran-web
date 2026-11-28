export const formatPrice = (value) =>
  'Rs. ' + Number(value || 0).toLocaleString('en-PK', { maximumFractionDigits: 0 })

export const formatDate = (value, withTime = false) =>
  new Date(value).toLocaleString('en-PK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: 'numeric', minute: '2-digit' } : {}),
  })

export const slugify = (text) =>
  String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')

export const toList = (text) =>
  String(text || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

export const errorMessage = (err) => err?.message || err?.error_description || 'Something went wrong. Please try again.'
