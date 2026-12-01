import { supabase } from './supabase'
import { STORE_NAME, SITE_URL } from './config'

export const STATUS_MESSAGES = {
  pending: 'We have received your order and it is waiting for confirmation.',
  confirmed: 'Your order is confirmed and will be prepared soon.',
  processing: 'Your order is being packed.',
  shipped: 'Your order has been shipped and is on the way. Please keep cash ready for delivery.',
  delivered: 'Your order has been delivered. We hope you love it!',
  cancelled: 'Your order has been cancelled. Please contact us if this is unexpected.',
}

/**
 * Asks the `order-status-email` Edge Function to email the customer.
 * Never throws: returns { sent } / { skipped } / { error } so the admin UI can show a toast.
 */
export async function sendStatusEmail(orderId) {
  try {
    const { data, error } = await supabase.functions.invoke('order-status-email', { body: { order_id: orderId } })
    if (error) {
      let message = error.message
      try {
        const body = await error.context?.json?.()
        if (body?.error) message = body.error
      } catch {
        /* keep the generic message */
      }
      return { error: message }
    }
    return data || {}
  } catch (err) {
    return { error: err?.message || 'Email could not be sent' }
  }
}

/** Text for a WhatsApp status update the admin can send to the customer. */
export const statusWhatsAppText = (order) =>
  [
    `Assalam o Alaikum ${order.customer_name},`,
    `Your ${STORE_NAME} order ${order.order_number} is now *${order.status.toUpperCase()}*.`,
    STATUS_MESSAGES[order.status] || '',
    SITE_URL ? `Track it here: ${SITE_URL}/account/orders` : '',
  ]
    .filter(Boolean)
    .join('\n')
