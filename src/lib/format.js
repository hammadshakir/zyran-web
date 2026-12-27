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

// Friendlier text for the "too many emails" error on sign up / forgot password.
const isEmailRateLimit = (err) => err?.code === 'over_email_send_rate_limit' || /email rate limit/i.test(err?.message || '')

export const errorMessage = (err) => {
  if (isEmailRateLimit(err)) return "We can't send more emails right now. Please try again in a little while."
  return err?.message || err?.error_description || 'Something went wrong. Please try again.'
}
