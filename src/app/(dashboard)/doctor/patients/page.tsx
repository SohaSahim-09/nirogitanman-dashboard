'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { User, MessageSquare, Calendar, History, Search } from 'lucide-react'

export default function DoctorPatientsPage() {
  const supabase = createClient()

  const [loading, setLoading] = useState(true)
  const [appointments, setAppointments] = useState<any[]>([])
  const [patientsList, setPatientsList] = useState<any[]>([])
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        fetchAppointments(user.id)
      }
    })
  }, [])

  async function fetchAppointments(userId: string) {
    setLoading(true)
    try {
      const { data } = await ((supabase as any).from('bookings') as any)
        .select('*')
        .eq('provider_id', userId)
        .order('appointment_date', { ascending: false })

      const list = data || []
      setAppointments(list)

      // Calculate distinct patient ids
      const patientIds = Array.from(new Set(list.map((b: any) => b.patient_id)))
      const pList = (patientIds as string[]).map(pId => {
        const pBookings = list.filter((b: any) => b.patient_id === pId)
        return {
          id: pId,
          totalVisits: pBookings.length,
          lastVisit: pBookings[0]?.appointment_date || '',
          bookings: pBookings
        }
      })
      setPatientsList(pList)
      if (pList.length > 0) {
        setSelectedPatientId(pList[0].id)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
        <span className="spinner" />
      </div>
    )
  }

  const filteredPatients = patientsList.filter(p => 
    p.id.toLowerCase().includes(search.toLowerCase())
  )

  const activePatient = patientsList.find(p => p.id === selectedPatientId)

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Patient Queue & Histories 🩺</h2>
        <p className="page-subtitle">View your patient directory, session timelines, notes, and medical logs.</p>
      </div>

      {patientsList.length === 0 ? (
        <div className="card">
          <div className="card-body" style={{ textAlign: 'center', padding: '40px' }}>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9375rem' }}>No patients have booked appointments with you yet.</p>
          </div>
        </div>
      ) : (
        <div className="grid-3" style={{ alignItems: 'flex-start' }}>
          {/* Patients Column List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="card" style={{ padding: '12px' }}>
              <div style={{ position: 'relative' }}>
                <input 
                  type="text"
                  className="input"
                  placeholder="Search Patient ID..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  style={{ paddingLeft: '36px' }}
                />
                <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-light)' }} />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {filteredPatients.map(p => (
                <button
                  key={p.id}
                  onClick={() => setSelectedPatientId(p.id)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '16px',
                    border: '1.5px solid',
                    borderColor: selectedPatientId === p.id ? 'var(--color-primary)' : 'var(--color-border-light)',
                    background: selectedPatientId === p.id ? 'var(--color-primary-light)' : 'var(--color-surface)',
                    borderRadius: 'var(--radius-md)',
                    cursor: 'pointer',
                    transition: 'all var(--transition-fast)'
                  }}
                >
                  <div style={{ fontWeight: 600, color: 'var(--color-text)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <User size={16} className="text-primary" /> ID: {p.id.substring(0, 8)}...
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: '8px' }}>
                    <span>Consultations: {p.totalVisits}</span>
                    <span>Last visit: {p.lastVisit}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Details Column View */}
          <div className="card" style={{ gridColumn: 'span 2' }}>
            <div className="card-header">
              <span className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <History size={18} className="text-primary" /> Session History: Patient ID {selectedPatientId?.substring(0, 12)}...
              </span>
            </div>
            <div className="card-body">
              {activePatient ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {activePatient.bookings.map((booking: any) => (
                    <div key={booking.id} style={{
                      padding: '16px',
                      border: '1px solid var(--color-border-light)',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--color-bg)'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <span style={{ fontSize: '0.875rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Calendar size={14} /> {new Date(booking.appointment_date).toLocaleDateString()} at {booking.appointment_time}
                        </span>
                        <span className={`badge ${
                          booking.status === 'confirmed' ? 'badge-success' :
                          booking.status === 'pending' ? 'badge-warning' :
                          booking.status === 'completed' ? 'badge-info' : 'badge-default'
                        }`}>
                          {booking.status}
                        </span>
                      </div>

                      {booking.notes && (
                        <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)', marginTop: '8px', display: 'flex', gap: '6px' }}>
                          <MessageSquare size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                          <span>Patient Notes: &ldquo;{booking.notes}&rdquo;</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ color: 'var(--color-text-light)', fontSize: '0.875rem' }}>Select a patient to view consultation history.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
