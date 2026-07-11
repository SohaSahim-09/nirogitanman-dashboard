'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Bell, Menu, Settings, LogOut, ChevronDown,
  User, Leaf, Sun
} from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import type { UserRole } from '@/lib/supabase/types'
import styles from './TopNav.module.css'

/** Map pathname to a readable page title */
const PAGE_TITLES: Record<string, string> = {
  '/patient':              'Dashboard',
  '/patient/book':         'Book Consultation',
  '/patient/diet':         'AI Diet Planner',
  '/patient/chat':         'Wellness Chatbot',
  '/patient/store':        'Medicine Store',
  '/patient/profile':      'Profile & Settings',
  '/doctor':               'Dashboard',
  '/doctor/calendar':      'Appointments',
  '/doctor/patients':      'Patient Queue',
  '/doctor/prescriptions': 'Prescriptions',
  '/doctor/profile':       'Profile & Settings',
  '/doctor/onboarding':    'Complete Your Profile',
  '/expert':               'Dashboard',
  '/expert/sessions':      'Session Requests',
  '/expert/content':       'Content & Plans',
  '/expert/profile':       'Profile & Settings',
  '/expert/onboarding':    'Complete Your Profile',
  '/admin':                'Admin Overview',
  '/admin/doctors':        'Doctors Management',
  '/admin/experts':        'Experts Management',
  '/admin/patients':       'Patients Overview',
  '/admin/bookings':       'All Bookings',
}

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

interface TopNavProps {
  onMenuToggle: () => void
}

export function TopNav({ onMenuToggle }: TopNavProps) {
  const { profile, role, signOut, user } = useAuth()
  const pathname = usePathname()
  // Only show Preview As dropdown for demo accounts that are NOT admin
  const isDemo = (user?.email === 'sheikh9soha@gmail.com' || user?.email === 'test@gmail.com') && role !== 'admin'
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const pageTitle = PAGE_TITLES[pathname] ?? 'Dashboard'

  function getInitials(name: string | null) {
    if (!name) return '?'
    return name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
  }

  const firstName = profile?.full_name?.split(' ')[0] ?? 'there'
  const currentRole: UserRole = role ?? 'patient'

  // Close dropdown on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false)
      }
    }
    if (dropdownOpen) document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [dropdownOpen])

  // Close dropdown on route change
  useEffect(() => { setDropdownOpen(false) }, [pathname])

  return (
    <header className={styles.topNav} role="banner">
      {/* Left */}
      <div className={styles.navLeft}>
        <button
          id="sidebar-toggle"
          className={styles.menuToggle}
          onClick={onMenuToggle}
          aria-label="Toggle sidebar"
        >
          <Menu size={20} />
        </button>

        <h1 className={styles.pageTitle}>{pageTitle}</h1>
      </div>

      {/* Right */}
      <div className={styles.navRight}>
        {isDemo && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginRight: '16px' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 750, color: 'var(--color-accent-dark)', letterSpacing: '0.05em' }}>PREVIEW AS:</span>
            <select
              value={currentRole}
              onChange={(e) => {
                const targetRole = e.target.value;
                document.cookie = `niro_preview_role=${targetRole}; path=/; max-age=86400;`;
                window.location.href = `/${targetRole}`;
              }}
              style={{
                background: 'var(--color-accent-light)',
                border: '1px solid var(--color-accent)',
                borderRadius: '6px',
                padding: '4px 6px',
                fontSize: '0.75rem',
                fontWeight: 700,
                color: 'var(--color-accent-dark)',
                cursor: 'pointer',
                outline: 'none'
              }}
            >
              <option value="patient">Patient Portal</option>
              <option value="doctor">Doctor Portal</option>
              <option value="expert">Expert Portal</option>
            </select>
          </div>
        )}

        {/* Notifications */}
        <button
          id="notifications-btn"
          className={styles.iconBtn}
          aria-label="Notifications"
          title="Notifications"
        >
          <Bell size={18} strokeWidth={1.75} />
          <span className={styles.notifDot} aria-hidden="true" />
        </button>

        {/* Profile dropdown */}
        <div className={styles.dropdownWrapper} ref={dropdownRef}>
          <button
            id="profile-menu-btn"
            className={styles.profileBtn}
            onClick={() => setDropdownOpen(v => !v)}
            aria-expanded={dropdownOpen}
            aria-haspopup="menu"
          >
            <div className={styles.profileAvatar}>
              {getInitials(profile?.full_name ?? null)}
            </div>
            <span className={styles.profileName}>
              {profile?.full_name || 'Wellness User'}
            </span>
            <ChevronDown size={14} className={styles.profileChevron} />
          </button>

          {dropdownOpen && (
            <div className={styles.dropdown} role="menu">
              {/* Header */}
              <div className={styles.dropdownHeader}>
                <div className={styles.dropdownName}>
                  {profile?.full_name || 'Wellness User'}
                </div>
                <div className={styles.dropdownEmail}>
                  {profile?.email}
                </div>
              </div>

              {/* Items */}
              <Link
                href={`/${currentRole}/profile`}
                className={styles.dropdownItem}
                role="menuitem"
              >
                <User size={15} />
                Profile & Settings
              </Link>

              <Link
                href={`/${currentRole}`}
                className={styles.dropdownItem}
                role="menuitem"
              >
                <Leaf size={15} />
                My Dashboard
              </Link>

              <div className={styles.dropdownDivider} />

              <Link
                href={`/${currentRole}/profile`}
                className={styles.dropdownItem}
                role="menuitem"
              >
                <Settings size={15} />
                Account Settings
              </Link>

              <div className={styles.dropdownDivider} />

              <button
                id="signout-btn"
                className={`${styles.dropdownItem} ${styles.danger}`}
                onClick={() => { setDropdownOpen(false); signOut() }}
                role="menuitem"
              >
                <LogOut size={15} />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
