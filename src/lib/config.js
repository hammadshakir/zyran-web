export const STORE_NAME = 'Zyran Fragrances'
export const ADMIN_EMAIL = 'hammadshakir348@gmail.com'
export const CONTACT_EMAIL = ADMIN_EMAIL

// WhatsApp chat number (international format, digits only: 0304-5999511 -> 923045999511)
// Your live website address (used in status emails / WhatsApp messages). Set VITE_SITE_URL in .env
export const SITE_URL = (import.meta.env.VITE_SITE_URL || (typeof window !== 'undefined' ? window.location.origin : '')).replace(/\/$/, '')

export const WHATSAPP_NUMBER = '923045999511'
export const WHATSAPP_DISPLAY = '0304 5999511'
export const whatsappLink = (text = '') =>
  `https://wa.me/${WHATSAPP_NUMBER}${text ? `?text=${encodeURIComponent(text)}` : ''}`

// Keep these two in sync with place_order() in supabase/schema.sql
export const SHIPPING_FEE = 250
export const FREE_SHIPPING_THRESHOLD = 5000

export const FAMILIES = [
  { name: 'Oud', blurb: 'Smoky, resinous, regal', tint: '#6b4a2b' },
  { name: 'Floral', blurb: 'Rose, jasmine, petals', tint: '#8a2c3b' },
  { name: 'Oriental', blurb: 'Amber, spice, vanilla', tint: '#b9822f' },
  { name: 'Woody', blurb: 'Sandal, cedar, vetiver', tint: '#9c7b5b' },
  { name: 'Fresh', blurb: 'Citrus, aquatic, green', tint: '#c7b46a' },
  { name: 'Musk', blurb: 'Soft, skin-close, clean', tint: '#5b4a6e' },
]

export const CONCENTRATIONS = ['Extrait de Parfum', 'Eau de Parfum', 'Eau de Toilette', 'Attar', 'Body Mist']
export const GENDERS = ['Unisex', 'Men', 'Women']

export const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled']
export const PAYMENT_STATUSES = ['unpaid', 'paid', 'refunded']

export const calcShipping = (subtotal) => (subtotal <= 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE)
