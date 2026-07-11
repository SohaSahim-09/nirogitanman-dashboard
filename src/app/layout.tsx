import type { Metadata } from 'next'
import './globals.css'
import { AuthProvider } from '@/lib/auth-context'
import { ToastProvider } from '@/contexts/ToastContext'

export const metadata: Metadata = {
  title: 'Nirogitanman — Holistic Wellness Dashboard',
  description: 'Your personal Ayurveda, Allopathy & Yoga wellness platform. Book consultations, track your health, and access AI-powered wellness guidance.',
  keywords: 'Ayurveda, wellness, yoga, holistic health, telemedicine, diet planner',
  icons: {
    icon: '/logo.png',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <ToastProvider>
            {children}
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  )
}
