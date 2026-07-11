'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'

interface BookingRow {
  id: string
  patient_id: string
  provider_id: string
  booking_type: 'doctor' | 'expert'
  appointment_date: string
  appointment_time: string
  status: string
  consultation_fee: number
  patientName?: string
  providerName?: string
}

export default function AdminBookingsPage() {
  const supabase = createClient()
  const [bookings, setBookings] = useState<BookingRow[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'pending' | 'confirmed' | 'completed' | 'cancelled'>('all')

  const fetchBookings = useCallback(async () => {
    setLoading(true)
    const [bookingsRes, profilesRes, doctorsRes, expertsRes] = await Promise.all([
      (supabase as any).from('bookings').select('*').order('appointment_date', { ascending: false }),
      (supabase as any).from('profiles').select('id, full_name, role'),
      (supabase as any).from('doctor_profiles').select('id, full_name'),
      (supabase as any).from('expert_profiles').select('id, full_name'),
    ])

    const profileMap: Record<string, string> = {}
    ;(profilesRes.data || []).forEach((p: any) => { profileMap[p.id] = p.full_name || p.id.substring(0, 8) + '...' })

    const doctorMap: Record<string, string> = {}
    ;(doctorsRes.data || []).forEach((d: any) => { doctorMap[d.id] = d.full_name })

    const expertMap: Record<string, string> = {}
    ;(expertsRes.data || []).forEach((e: any) => { expertMap[e.id] = e.full_name })

    const enriched: BookingRow[] = (bookingsRes.data || []).map((b: any) => ({
      ...b,
      patientName: profileMap[b.patient_id] || b.patient_id.substring(0, 8) + '...',
      providerName: b.booking_type === 'doctor'
        ? (doctorMap[b.provider_id] || b.provider_id.substring(0, 8) + '...')
        : (expertMap[b.provider_id] || b.provider_id.substring(0, 8) + '...'),
    }))

    setBookings(enriched)
    setLoading(false)
  }, [])

  useEffect(() => { fetchBookings() }, [fetchBookings])

  const filtered = filter === 'all' ? bookings : bookings.filter(b => b.status === filter)

  const statusBadge = (s: string) => {
    const map: Record<string, string> = {
      pending: 'badge-warning', confirmed: 'badge-info',
      completed: 'badge-success', cancelled: 'badge-default',
    }
    return <span className={`badge ${map[s] || 'badge-default'}`}>{s}</span>
  }

  const FILTERS = ['all', 'pending', 'confirmed', 'completed', 'cancelled'] as const

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">All Bookings 📋</h2>
        <p className="page-subtitle">Platform-wide read-only view of every consultation booking.</p>
      </div>

      {/* Filter tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
        {FILTERS.map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            style={{
              padding: '6px 16px', borderRadius: '20px', border: '1.5px solid',
              borderColor: filter === f ? '#2D4A34' : 'var(--color-border-light)',
              background: filter === f ? '#2D4A34' : 'transparent',
              color: filter === f ? '#fff' : 'var(--color-text-muted)',
              fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer',
              transition: 'all 0.15s ease',
              textTransform: 'capitalize',
            }}
          >
            {f === 'all' ? `All (${bookings.length})` : `${f} (${bookings.filter(b => b.status === f).length})`}
          </button>
        ))}
      </div>

      <div className="card">
        <div className="card-body">
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
              <span className="spinner" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="empty-state"><p className="empty-state-text">No bookings found.</p></div>
          ) : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Patient</th>
                    <th>Provider</th>
                    <th>Type</th>
                    <th>Date</th>
                    <th>Time</th>
                    <th>Fee</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(b => (
                    <tr key={b.id}>
                      <td style={{ fontWeight: 600 }}>{b.patientName}</td>
                      <td>{b.providerName}</td>
                      <td>
                        <span style={{
                          fontSize: '0.75rem', fontWeight: 600, padding: '2px 8px',
                          borderRadius: '4px', textTransform: 'uppercase', letterSpacing: '0.04em',
                          background: b.booking_type === 'doctor' ? 'rgba(46,139,122,0.10)' : 'rgba(217,164,65,0.12)',
                          color: b.booking_type === 'doctor' ? '#2E8B7A' : '#7A6E3D',
                        }}>
                          {b.booking_type}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.875rem' }}>
                        {new Date(b.appointment_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </td>
                      <td style={{ fontSize: '0.875rem' }}>{b.appointment_time}</td>
                      <td>₹{b.consultation_fee}</td>
                      <td>{statusBadge(b.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
