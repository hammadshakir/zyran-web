import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <CartProvider>
          <App />
          <Toaster
            position="bottom-center"
            toastOptions={{
              style: {
                background: '#17140f',
                color: '#efe8dc',
                border: '1px solid rgba(201,169,110,.25)',
                fontFamily: 'Manrope, sans-serif',
                fontSize: '14px',
              },
              success: { iconTheme: { primary: '#c9a96e', secondary: '#0a0908' } },
            }}
          />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
)
