import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { calcShipping } from '../lib/config'

const CartContext = createContext(null)
const STORAGE_KEY = 'izaura_cart_v1'
const MAX_QTY = 20

const readCart = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readCart)
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      /* storage unavailable — cart lives in memory only */
    }
  }, [items])

  const addItem = useCallback((product, quantity = 1, { silent = false } = {}) => {
    if (!product || product.stock <= 0) {
      toast.error('This fragrance is sold out')
      return
    }
    const limit = Math.min(MAX_QTY, product.stock)
    setItems((prev) => {
      const existing = prev.find((i) => i.id === product.id)
      if (existing) {
        return prev.map((i) =>
          i.id === product.id ? { ...i, quantity: Math.min(limit, i.quantity + quantity), stock: product.stock } : i
        )
      }
      return [
        ...prev,
        {
          id: product.id,
          slug: product.slug,
          name: product.name,
          price: Number(product.price),
          image_url: product.image_url,
          accent: product.accent,
          size_ml: product.size_ml,
          stock: product.stock,
          quantity: Math.min(limit, quantity),
        },
      ]
    })
    if (!silent) {
      toast.success(`${product.name} added to your bag`)
      setIsOpen(true)
    }
  }, [])

  const updateQuantity = useCallback((id, quantity) => {
    setItems((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, quantity: Math.max(0, Math.min(quantity, Math.min(MAX_QTY, i.stock ?? MAX_QTY))) } : i))
        .filter((i) => i.quantity > 0)
    )
  }, [])

  const removeItem = useCallback((id) => setItems((prev) => prev.filter((i) => i.id !== id)), [])
  const clearCart = useCallback(() => setItems([]), [])

  const value = useMemo(() => {
    const count = items.reduce((n, i) => n + i.quantity, 0)
    const subtotal = items.reduce((n, i) => n + i.price * i.quantity, 0)
    const shipping = calcShipping(subtotal)
    return {
      items,
      count,
      subtotal,
      shipping,
      total: subtotal + shipping,
      isOpen,
      openCart: () => setIsOpen(true),
      closeCart: () => setIsOpen(false),
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }
  }, [items, isOpen, addItem, updateQuantity, removeItem, clearCart])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export const useCart = () => {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>')
  return ctx
}
