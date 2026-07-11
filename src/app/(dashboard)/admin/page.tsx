'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Users, Stethoscope, Star, CalendarDays, AlertTriangle, ShoppingBag, Calendar as CalendarIcon, Clock, ChevronRight } from 'lucide-react'
import { DashboardHeroBanner } from '@/components/layout/DashboardHeroBanner'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'

interface Stats {
  totalPatients: number
  totalDoctors: number
  totalExperts: number
  totalBookings: number
  pendingVerifications: number
  totalOrders: number
}

interface MonthlyData {
  month: string
  bookings: number
}

interface UpcomingBooking {
  id: string
  patient_name: string
  provider_name: string
  appointment_date: string
  appointment_time: string
  status: string
  booking_type: string
}

const STAT_CARDS = [
  { key: 'totalPatients',        label: 'Total Patients',         icon: Users,        color: '#2D4A34', bg: 'rgba(45,74,52,0.10)' },
  { key: 'totalDoctors',         label: 'Total Doctors',          icon: Stethoscope,  color: '#2E8B7A', bg: 'rgba(46,139,122,0.10)' },
  { key: 'totalExperts',         label: 'Total Experts',          icon: Star,         color: '#D9A54A', bg: 'rgba(217,165,74,0.12)' },
  { key: 'totalBookings',        label: 'Total Bookings',         icon: CalendarDays, color: '#5B7E6A', bg: 'rgba(91,126,106,0.10)' },
  { key: 'pendingVerifications', label: 'Pending Verifications',  icon: AlertTriangle,color: '#7A6E3D', bg: 'rgba(122,110,61,0.10)' },
  { key: 'totalOrders',          label: 'Medicine Orders',        icon: ShoppingBag,  color: '#6B7280', bg: 'rgba(107,114,128,0.10)' },
]

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
const DAYS_OF_WEEK = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

export default function AdminOverviewPage() {
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<Stats>({
    totalPatients: 0, totalDoctors: 0, totalExperts: 0,
    totalBookings: 0, pendingVerifications: 0, totalOrders: 0,
  })
  const [chartData, setChartData] = useState<MonthlyData[]>([])
  const [upcomingBookings, setUpcomingBookings] = useState<UpcomingBooking[]>([])
  const [bookingsListForCalendar, setBookingsListForCalendar] = useState<string[]>([]) // dates list

  // Calendar Widget state
  const calendarYear = 2026
  const calendarMonth = 6 // July (0-indexed: 6)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const todayStr = new Date().toISOString().split('T')[0]

      const [profiles, bookings, orders, doctors, experts] = await Promise.all([
        (supabase as any).from('profiles').select('role, created_at'),
        (supabase as any).from('bookings').select('id, appointment_date, created_at, patient_id, provider_id, appointment_time, status, booking_type'),
        (supabase as any).from('orders').select('id'),
        (supabase as any).from('doctor_profiles').select('verification_status'),
        (supabase as any).from('expert_profiles').select('verification_status'),
      ])

      const allProfiles: any[] = profiles.data || []
      const allBookings: any[] = bookings.data || []
      const allDoctors: any[] = doctors.data || []
      const allExperts: any[] = experts.data || []

      const totalPatients = allProfiles.filter((p: any) => p.role === 'patient').length
      const totalDoctors  = allDoctors.length
      const totalExperts  = allExperts.length
      const totalBookings = allBookings.length
      const pendingVerifications =
        allDoctors.filter((d: any) => d.verification_status === 'pending').length +
        allExperts.filter((e: any) => e.verification_status === 'pending').length
      const totalOrders = (orders.data || []).length

      setStats({ totalPatients, totalDoctors, totalExperts, totalBookings, pendingVerifications, totalOrders })

      // Build monthly bookings chart (last 6 months)
      const now = new Date()
      const monthly: Record<string, number> = {}
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
        monthly[`${d.getFullYear()}-${d.getMonth()}`] = 0
      }
      allBookings.forEach((b: any) => {
        const d = new Date(b.appointment_date || b.created_at)
        const key = `${d.getFullYear()}-${d.getMonth()}`
        if (key in monthly) monthly[key]++
      })
      const chart = Object.entries(monthly).map(([key, count]) => {
        const [y, m] = key.split('-').map(Number)
        return { month: `${MONTH_NAMES[m]} '${String(y).slice(2)}`, bookings: count }
      })
      setChartData(chart)

      // Calendar dates with bookings
      setBookingsListForCalendar(allBookings.map((b: any) => b.appointment_date))

      // Build Upcoming bookings details (limit 5)
      const upcomingData = allBookings
        .filter((b: any) => b.appointment_date >= todayStr && b.status !== 'cancelled')
        .sort((a: any, b: any) => a.appointment_date.localeCompare(b.appointment_date) || a.appointment_time.localeCompare(b.appointment_time))
        .slice(0, 5)

      if (upcomingData.length > 0) {
        const uids = Array.from(new Set([
          ...upcomingData.map((b: any) => b.patient_id),
          ...upcomingData.map((b: any) => b.provider_id)
        ]))

        const { data: profilesList } = await (supabase as any)
          .from('profiles')
          .select('id, full_name')
          .in('id', uids)

        const nameMap: Record<string, string> = {}
        profilesList?.forEach((p: any) => {
          nameMap[p.id] = p.full_name || 'User'
        })

        setUpcomingBookings(upcomingData.map((b: any) => ({
          id: b.id,
          patient_name: nameMap[b.patient_id] || 'Seeded Patient',
          provider_name: nameMap[b.provider_id] || 'Provider',
          appointment_date: b.appointment_date,
          appointment_time: b.appointment_time,
          status: b.status,
          booking_type: b.booking_type,
        })))
      } else {
        setUpcomingBookings([])
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  // Small Calendar widget days calculation
  const calendarDays = (() => {
    const firstDay = new Date(calendarYear, calendarMonth, 1).getDay()
    const numDays = new Date(calendarYear, calendarMonth + 1, 0).getDate()
    const days: (Date | null)[] = []
    for (let i = 0; i < firstDay; i++) days.push(null)
    for (let i = 1; i <= numDays; i++) days.push(new Date(calendarYear, calendarMonth, i))
    return days
  })()

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '60px' }}>
        <span className="spinner" />
      </div>
    )
  }

  return (
    <div>
      <DashboardHeroBanner role="admin" />
      <div className="page-header">
        <h2 className="page-title">Platform Overview 🛡️</h2>
        <p className="page-subtitle">Real-time snapshot of the entire Nirogitanman platform activity.</p>
      </div>

      <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap', alignItems: 'flex-start' }}>
        {/* Left Column: Stat Cards + Trend Chart */}
        <div style={{ flex: '2 1 650px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Stat Cards Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
            {STAT_CARDS.map(card => {
              const Icon = card.icon
              const value = stats[card.key as keyof Stats]
              return (
                <div key={card.key} className="card" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div style={{
                    width: '46px', height: '46px', borderRadius: '12px',
                    background: card.bg, display: 'flex', alignItems: 'center',
                    justifyContent: 'center', flexShrink: 0
                  }}>
                    <Icon size={20} color={card.color} strokeWidth={1.75} />
                  </div>
                  <div>
                    <div style={{ fontSize: '1.625rem', fontWeight: 700, fontFamily: 'var(--font-heading)', color: 'var(--color-text)', lineHeight: 1.1 }}>
                      {value}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: '2px', fontWeight: 500 }}>
                      {card.label}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Bookings Trend Chart */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Bookings Trend (Last 6 Months)</span>
            </div>
            <div className="card-body" style={{ paddingTop: '8px' }}>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={chartData} margin={{ top: 8, right: 16, left: -8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-light)" vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 11, fill: 'var(--color-text-muted)', fontFamily: 'var(--font-body)' }}
                    axisLine={false} tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: 'var(--color-text-muted)', fontFamily: 'var(--font-body)' }}
                    axisLine={false} tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: '#fff', border: '1px solid var(--color-border-light)',
                      borderRadius: '10px', fontSize: '0.8125rem',
                      fontFamily: 'var(--font-body)', boxShadow: '0 4px 16px rgba(0,0,0,0.08)'
                    }}
                    cursor={{ fill: 'rgba(45,74,52,0.06)' }}
                  />
                  <Bar dataKey="bookings" fill="#2D4A34" radius={[6, 6, 0, 0]} maxBarSize={44} name="Bookings" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Right Column: Calendar Widget + Upcoming Appointments Widget */}
        <div style={{ flex: '1 1 320px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Calendar Widget Card */}
          <div className="card" style={{ padding: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px', borderBottom: '1px solid var(--color-border-light)', paddingBottom: '10px' }}>
              <CalendarIcon size={16} className="text-primary" />
              <span style={{ fontSize: '0.875rem', fontWeight: 700, fontFamily: 'var(--font-heading)' }}>
                July 2026
              </span>
              <span className="badge badge-success" style={{ fontSize: '0.625rem', marginLeft: 'auto' }}>Active Month</span>
            </div>

            {/* Calendar grid */}
            <div>
              {/* Weekdays */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', textAlign: 'center', fontSize: '0.75rem', color: 'var(--color-text-muted)', fontWeight: 600, marginBottom: '8px' }}>
                {DAYS_OF_WEEK.map((d, i) => <div key={i}>{d}</div>)}
              </div>

              {/* Days grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px', textAlign: 'center' }}>
                {calendarDays.map((day, i) => {
                  if (!day) return <div key={i} />

                  const dateStr = day.toISOString().split('T')[0]
                  const hasBooking = bookingsListForCalendar.includes(dateStr)
                  const isToday = new Date().toDateString() === day.toDateString()

                  return (
                    <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative' }}>
                      <span style={{
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        width: '26px',
                        height: '26px',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: isToday ? 'var(--color-primary)' : 'transparent',
                        color: isToday ? '#fff' : 'var(--color-text)',
                      }}>
                        {day.getDate()}
                      </span>
                      {hasBooking && (
                        <span style={{
                          width: '4px',
                          height: '4px',
                          background: 'var(--color-accent)',
                          borderRadius: '50%',
                          marginTop: '2px',
                          position: 'absolute',
                          bottom: '-2px'
                        }} />
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Upcoming Consultations Widget Card */}
          <div className="card">
            <div className="card-header" style={{ padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="card-title" style={{ fontSize: '0.875rem' }}>Upcoming Sessions</span>
              <Link href="/admin/bookings" style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', color: 'var(--color-primary)', fontWeight: 600 }}>
                View All <ChevronRight size={12} />
              </Link>
            </div>
            <div className="card-body" style={{ padding: '0 16px 16px 16px' }}>
              {upcomingBookings.length === 0 ? (
                <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)', margin: 0, textAlign: 'center', padding: '20px 0' }}>
                  No upcoming sessions.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {upcomingBookings.map(b => {
                    const isConfirmed = b.status === 'confirmed'
                    return (
                      <div key={b.id} style={{
                        padding: '10px',
                        border: '1px solid var(--color-border-light)',
                        borderRadius: '8px',
                        background: 'var(--color-surface)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px'
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-text)' }}>
                            {b.patient_name}
                          </span>
                          <span className={`badge ${isConfirmed ? 'badge-success' : 'badge-warning'}`} style={{ fontSize: '0.625rem', padding: '1px 5px' }}>
                            {b.status}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.6875rem', color: 'var(--color-text-muted)' }}>
                          with <strong>{b.provider_name}</strong>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.6875rem', color: 'var(--color-text-muted)' }}>
                          <Clock size={11} /> {new Date(b.appointment_date).toLocaleDateString()} @ {b.appointment_time}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
