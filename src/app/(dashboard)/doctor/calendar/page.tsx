'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import { Check, X, Calendar, Clock, User, MessageSquare } from 'lucide-react'

export default function DoctorCalendarPage() {
  const supabase = createClient()
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const [bookings, setBookings] = useState<any[]>([])

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        setUser(user)
        fetchBookings(user.id)
      }
    })
  }, [])

  async function fetchBookings(userId: string) {
    setLoading(true)
    try {
      const { data } = await ((supabase as any).from('bookings') as any)
        .select('*')
        .eq('provider_id', userId)
        .order('appointment_date', { ascending: true })
        .order('appointment_time', { ascending: true })
      setBookings(data || [])
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  async function handleUpdateStatus(bookingId: string, newStatus: 'confirmed' | 'cancelled') {
    try {
      const { error } = await ((supabase as any).from('bookings') as any)
        .update({ status: newStatus } as any)
        .eq('id', bookingId)

      if (error) throw error

      toast('success', `Session ${newStatus.toUpperCase()}`, `Appointment has been ${newStatus} successfully.`)
      if (user) fetchBookings(user.id)
    } catch (e: any) {
      toast('error', 'Update Failed', e.message)
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
        <span className="spinner" />
      </div>
    )
  }

  const pending = bookings.filter(b => b.status === 'pending')
  const upcoming = bookings.filter(b => b.status === 'confirmed')
  const past = bookings.filter(b => b.status === 'completed' || b.status === 'cancelled')

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Appointment Schedule Manager 🗓️</h2>
        <p className="page-subtitle">Accept booking requests, view confirmation queues, and manage clinical schedules.</p>
      </div>

      <div className="grid-2">
        {/* Pending Requests Queue */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Pending Session Request Queue ({pending.length})</span>
          </div>
          <div className="card-body">
            {pending.length === 0 ? (
              <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>No pending session requests.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {pending.map(b => (
                  <div key={b.id} style={{
                    padding: '16px',
                    border: '1.5px solid var(--color-accent-light)',
                    background: '#FCFBF9',
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.9375rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <User size={15} className="text-primary" /> Patient ID: {b.patient_id.substring(0, 8)}...
                        </div>
                        <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)', marginTop: '4px', display: 'flex', gap: '12px' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Calendar size={13} /> {b.appointment_date}</span>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Clock size={13} /> {b.appointment_time}</span>
                        </div>
                      </div>
                      <span className="badge badge-warning">₹{b.consultation_fee}</span>
                    </div>

                    {b.notes && (
                      <div style={{
                        padding: '10px',
                        background: 'var(--color-bg)',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '0.8125rem',
                        color: 'var(--color-text-muted)',
                        display: 'flex',
                        gap: '6px'
                      }}>
                        <MessageSquare size={13} style={{ flexShrink: 0, marginTop: 2 }} />
                        <span>&ldquo;{b.notes}&rdquo;</span>
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                      <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => handleUpdateStatus(b.id, 'confirmed')}>
                        <Check size={14} /> Accept & Confirm
                      </button>
                      <button className="btn btn-outline btn-sm" style={{ borderColor: '#C0392B', color: '#C0392B' }} onClick={() => handleUpdateStatus(b.id, 'cancelled')}>
                        <X size={14} /> Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Confirmed / Upcoming List */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Confirmed Upcoming Consultations ({upcoming.length})</span>
          </div>
          <div className="card-body">
            {upcoming.length === 0 ? (
              <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>No confirmed upcoming consultations.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {upcoming.map(b => (
                  <div key={b.id} style={{
                    padding: '14px',
                    border: '1px solid var(--color-border-light)',
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>Patient ID: {b.patient_id.substring(0, 8)}...</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: '2px', display: 'flex', gap: '8px' }}>
                        <span>📅 {b.appointment_date}</span>
                        <span>⏰ {b.appointment_time}</span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <span className="badge badge-success">Confirmed</span>
                      <button className="btn btn-ghost btn-sm" style={{ color: '#C0392B' }} onClick={() => handleUpdateStatus(b.id, 'cancelled')}>
                        Cancel
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
