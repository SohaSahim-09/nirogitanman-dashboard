'use client'
import React, { createContext, useContext, useState, useCallback } from 'react'

type ToastType = 'success' | 'error' | 'info' | 'warning'

interface Toast {
  id: string
  type: ToastType
  title: string
  message?: string
}

interface ToastContextValue {
  toasts: Toast[]
  toast: (type: ToastType, title: string, message?: string) => void
  dismiss: (id: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const dismiss = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  const toast = useCallback((type: ToastType, title: string, message?: string) => {
    const id = crypto.randomUUID()
    setToasts(prev => [...prev, { id, type, title, message }])
    setTimeout(() => dismiss(id), 4500)
  }, [dismiss])

  return (
    <ToastContext.Provider value={{ toasts, toast, dismiss }}>
      {children}
      <ToastContainer />
    </ToastContext.Provider>
  )
}

function ToastContainer() {
  const ctx = useContext(ToastContext)
  if (!ctx || ctx.toasts.length === 0) return null

  const COLORS: Record<ToastType, string> = {
    success: '#4A8B7F',
    error:   '#B85C38',
    warning: '#D9A54A',
    info:    '#5B8DB8',
  }

  const ICONS: Record<ToastType, string> = {
    success: '✓', error: '✕', warning: '!', info: 'i',
  }

  return (
    <div style={{ position:'fixed', bottom:24, right:24, zIndex:9999, display:'flex', flexDirection:'column', gap:10, maxWidth:360 }}>
      {ctx.toasts.map(t => (
        <div key={t.id} style={{
          display:'flex', alignItems:'flex-start', gap:12,
          padding:'14px 16px', background:'#fff',
          borderRadius:10, boxShadow:'0 8px 30px rgba(43,43,40,0.14)',
          borderLeft:`4px solid ${COLORS[t.type]}`,
          animation:'slideInRight 0.25s ease',
          fontFamily:'var(--font-body)',
        }}>
          <div style={{
            width:22, height:22, borderRadius:'50%', flexShrink:0, marginTop:1,
            background:COLORS[t.type], color:'#fff',
            display:'flex', alignItems:'center', justifyContent:'center',
            fontSize:'0.75rem', fontWeight:700,
          }}>
            {ICONS[t.type]}
          </div>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontWeight:600, fontSize:'0.875rem', color:'#2B2B28', marginBottom:2 }}>{t.title}</div>
            {t.message && <div style={{ fontSize:'0.8125rem', color:'#7A7A72', lineHeight:1.4 }}>{t.message}</div>}
          </div>
          <button onClick={() => ctx.dismiss(t.id)} style={{
            background:'none', border:'none', cursor:'pointer',
            color:'#A8A8A0', fontSize:'1rem', padding:'0 2px', lineHeight:1, flexShrink:0,
          }}>×</button>
        </div>
      ))}
      <style>{`@keyframes slideInRight{from{transform:translateX(24px);opacity:0}to{transform:translateX(0);opacity:1}}`}</style>
    </div>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be inside ToastProvider')
  return ctx
}
