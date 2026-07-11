'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, CalendarDays, Users, FileText,
  ShoppingBag, MessageCircle, BookOpen, Settings,
  Salad, Stethoscope, Star, LogOut, Leaf, Shield, ClipboardList,
  ChevronDown, ChevronRight
} from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import type { UserRole } from '@/lib/supabase/types'
import styles from './Sidebar.module.css'

interface NavItem {
  label: string
  icon: React.ElementType
  href?: string
  badge?: number
  children?: { label: string; href: string }[]
}

const NAV_CONFIG: Record<UserRole, NavItem[]> = {
  patient: [
    { label: 'Dashboard',        icon: LayoutDashboard, href: '/patient' },
    { label: 'Book Consultation',icon: CalendarDays,    href: '/patient/book' },
    { label: 'AI Diet Planner',  icon: Salad,           href: '/patient/diet' },
    { label: 'Wellness Chatbot', icon: MessageCircle,   href: '/patient/chat' },
    { label: 'Medicine Store',   icon: ShoppingBag,     href: '/patient/store' },
  ],
  doctor: [
    { label: 'Dashboard',        icon: LayoutDashboard, href: '/doctor' },
    { label: 'Appointments',     icon: CalendarDays,    href: '/doctor/calendar' },
    { label: 'Patient Queue',    icon: Users,           href: '/doctor/patients' },
    { label: 'Prescriptions',    icon: FileText,        href: '/doctor/prescriptions' },
  ],
  expert: [
    { label: 'Dashboard',        icon: LayoutDashboard, href: '/expert' },
    { label: 'Session Requests', icon: CalendarDays,    href: '/expert/sessions' },
    { label: 'Content & Plans',  icon: BookOpen,        href: '/expert/content' },
  ],
  admin: [
    { label: 'Overview',         icon: LayoutDashboard, href: '/admin' },
    {
      label: 'Doctors',
      icon: Stethoscope,
      children: [
        { label: 'All Doctors',     href: '/admin/doctors' },
        { label: 'Doctor Details',  href: '/admin/doctors/details' },
        { label: 'Add Doctor',      href: '/admin/doctors/add' },
        { label: 'Doctor Schedule', href: '/admin/doctors/schedule' },
      ]
    },
    {
      label: 'Experts',
      icon: Star,
      children: [
        { label: 'All Experts',     href: '/admin/experts' },
        { label: 'Expert Details',  href: '/admin/experts/details' },
        { label: 'Add Expert',      href: '/admin/experts/add' },
        { label: 'Expert Schedule', href: '/admin/experts/schedule' },
      ]
    },
    {
      label: 'Patients',
      icon: Users,
      children: [
        { label: 'All Patients',     href: '/admin/patients' },
        { label: 'Patient Details',  href: '/admin/patients/details' },
      ]
    },
    { label: 'All Bookings',     icon: ClipboardList,   href: '/admin/bookings' },
  ],
}


const ROLE_ICON: Record<UserRole, React.ReactNode> = {
  patient: <Leaf size={13} />,
  doctor:  <Stethoscope size={13} />,
  expert:  <Star size={13} />,
  admin:   <Shield size={13} />,
}


interface SidebarProps {
  open: boolean
  onClose: () => void
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const { profile, role, signOut } = useAuth()
  const pathname = usePathname()

  const currentRole: UserRole = role ?? 'patient'
  const navItems = NAV_CONFIG[currentRole]

  const [openSubmenus, setOpenSubmenus] = useState<Record<string, boolean>>({
    Doctors: false,
    Experts: false,
    Patients: false,
  })

  // Auto-expand submenus depending on the current active URL path
  useEffect(() => {
    if (currentRole === 'admin') {
      setOpenSubmenus({
        Doctors: pathname.startsWith('/admin/doctors'),
        Experts: pathname.startsWith('/admin/experts'),
        Patients: pathname.startsWith('/admin/patients'),
      })
    }
  }, [pathname, currentRole])

  /** Exact match for root dashboard, prefix match for sub-pages */
  function isActive(href: string) {
    if (href === `/${currentRole}`) return pathname === href
    return pathname.startsWith(href)
  }

  function getInitials(name: string | null) {
    if (!name) return '?'
    return name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
  }

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          className={styles.overlay}
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside className={`${styles.sidebar} ${open ? styles.open : ''}`} aria-label="Main navigation">

        {/* Brand */}
        <Link href={`/${currentRole}`} className={styles.brand} onClick={onClose}>
          <div className={styles.brandContainer}>
            <img src="/logo_circular.png" alt="Nirogitanman Logo" className={styles.brandLogo} />
            <div className={styles.brandTextContainer}>
              <span className={styles.brandTitle}>Nirogitanman</span>
              <span className={styles.brandTagline}>AYURVEDA &bull; AI &bull; WELLNESS</span>
            </div>
          </div>
        </Link>

        {/* Role badge */}
        <div className={styles.roleBadge}>
          <span className={styles.roleDot} />
          <span className={styles.roleLabel}>
            {ROLE_ICON[currentRole]}&nbsp;
            {currentRole === 'patient' ? 'Patient Portal' :
             currentRole === 'doctor'  ? 'Doctor Portal' :
             currentRole === 'expert'  ? 'Expert Portal' :
             'Admin Console'}
          </span>
        </div>

        {/* Main navigation */}
        <nav className={styles.navSection} aria-label="Portal navigation">
          <div className={styles.navSectionLabel}>Main Menu</div>

          {navItems.map(item => {
            const Icon = item.icon
            const hasChildren = !!item.children
            const active = item.href ? isActive(item.href) : (hasChildren && item.children!.some(c => pathname === c.href || pathname.startsWith(c.href + '/')))
            const isOpen = openSubmenus[item.label] ?? false

            if (hasChildren) {
              return (
                <div key={item.label} style={{ display: 'flex', flexDirection: 'column' }}>
                  <button
                    onClick={() => setOpenSubmenus(prev => ({ ...prev, [item.label]: !prev[item.label] }))}
                    className={`${styles.navItem} ${active ? styles.active : ''}`}
                    style={{ outline: 'none' }}
                  >
                    <span className={styles.navItemIcon}>
                      <Icon size={18} strokeWidth={active ? 2 : 1.75} />
                    </span>
                    <span className={styles.navItemLabel}>{item.label}</span>
                    <span style={{ display: 'flex', alignItems: 'center', opacity: 0.7, marginLeft: 'auto' }}>
                      {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </span>
                  </button>

                  {isOpen && (
                    <div className={styles.submenuContainer}>
                      {item.children!.map(child => {
                        const childActive = pathname === child.href || pathname.startsWith(child.href + '/')
                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            className={`${styles.submenuItem} ${childActive ? styles.active : ''}`}
                            onClick={onClose}
                          >
                            {child.label}
                          </Link>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            }

            return (
              <Link
                key={item.href}
                href={item.href!}
                className={`${styles.navItem} ${active ? styles.active : ''}`}
                onClick={onClose}
                aria-current={active ? 'page' : undefined}
              >
                <span className={styles.navItemIcon}>
                  <Icon size={18} strokeWidth={active ? 2 : 1.75} />
                </span>
                <span className={styles.navItemLabel}>{item.label}</span>
                {item.badge != null && item.badge > 0 && (
                  <span className={styles.navItemBadge}>{item.badge}</span>
                )}
              </Link>
            )
          })}

          <div className={styles.navDivider} />
          <div className={styles.navSectionLabel}>Account</div>

          {currentRole !== 'admin' && (
            <Link
              href={`/${currentRole}/profile`}
              className={`${styles.navItem} ${pathname.startsWith(`/${currentRole}/profile`) ? styles.active : ''}`}
              onClick={onClose}
            >
              <span className={styles.navItemIcon}><Settings size={18} strokeWidth={1.75} /></span>
              <span className={styles.navItemLabel}>Profile & Settings</span>
            </Link>
          )}
        </nav>

        {/* Bottom user card */}
        <div className={styles.sidebarBottom}>
          <div className={styles.userCard}>
            <div className={styles.userAvatar}>
              {getInitials(profile?.full_name ?? null)}
            </div>
            <div className={styles.userInfo}>
              <div className={styles.userName}>
                {profile?.full_name || 'Wellness User'}
              </div>
              <div className={styles.userEmail}>
                {profile?.email || ''}
              </div>
            </div>
            <button
              onClick={signOut}
              aria-label="Sign out"
              title="Sign out"
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'rgba(232,240,235,0.5)',
                padding: '4px',
                display: 'flex',
                alignItems: 'center',
                borderRadius: '6px',
                transition: 'color 0.15s, background 0.15s',
                flexShrink: 0,
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLButtonElement).style.color = '#fff'
                ;(e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.1)'
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLButtonElement).style.color = 'rgba(232,240,235,0.5)'
                ;(e.currentTarget as HTMLButtonElement).style.background = 'none'
              }}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>

      </aside>
    </>
  )
}
