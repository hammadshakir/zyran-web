import { useEffect } from 'react'
import toast from 'react-hot-toast'
import { supabase } from '../lib/supabase'
import { STATUS_MESSAGES } from '../lib/notify'

/**
 * While a customer is on the site, show a notification as soon as the admin
 * changes the status of one of their orders (Supabase Realtime).
 */
export default function useOrderStatusNotifications(userId) {
  useEffect(() => {
    if (!userId) return undefined
    const channel = supabase
      .channel(`order-status-${userId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders', filter: `user_id=eq.${userId}` },
        ({ new: next, old: prev }) => {
          if (!next?.status || prev?.status === next.status) return
          toast(`Order ${next.order_number} is now ${next.status}. ${STATUS_MESSAGES[next.status] || ''}`, {
            id: `order-${next.id}-${next.status}`,
            icon: next.status === 'cancelled' ? '⚠️' : '📦',
            duration: 7000,
          })
          window.dispatchEvent(new CustomEvent('order-updated', { detail: next }))
        }
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId])
}
