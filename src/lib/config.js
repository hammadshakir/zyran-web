export const STORE_NAME = 'Zyran Fragrances'
export const ADMIN_EMAIL = 'izaurascent@gmail.com'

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
