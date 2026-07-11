'use client'

import { useState } from 'react'
import { Sidebar } from './Sidebar'
import { TopNav } from './TopNav'
import styles from './DashboardLayout.module.css'

interface DashboardLayoutProps {
  children: React.ReactNode
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className={styles.shell}>
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      <div className={styles.main}>
        <TopNav onMenuToggle={() => setSidebarOpen(v => !v)} />
        <main className={styles.content} id="main-content">
          {children}
          <footer style={{ marginTop: '40px', paddingTop: '24px', borderTop: '1px solid var(--color-border-light)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <img src="/logo.png" alt="Nirogitanman Logo" style={{ maxHeight: '24px', width: 'auto', objectFit: 'contain' }} />
              <span style={{ fontSize: '0.9375rem', fontFamily: "'Playfair Display', serif", fontWeight: 'bold', color: '#2D4A34' }}>Nirogitanman</span>
              <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)', fontWeight: 500 }}>Ayurveda &bull; AI &bull; Wellness</span>
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-light)', fontFamily: 'var(--font-body)' }}>
              &copy; {new Date().getFullYear()} Nirogitanman. All rights reserved.
            </span>
          </footer>
        </main>
      </div>
    </div>
  )
}
