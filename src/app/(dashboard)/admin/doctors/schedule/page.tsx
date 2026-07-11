'use client'

import { useState, useEffect, useCallback, use } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { ChevronLeft, ChevronRight, Calendar, User, Clock, CheckCircle } from 'lucide-react'
import { useToast } from '@/contexts/ToastContext'

interface DoctorOption {
  id: string
  full_name: string
  specialty: string
}

interface Booking {
  id: string
  patient_name: string
  appointment_date: string
  appointment_time: string
  status: string
}

interface PageProps {
  searchParams: Promise<{ id?: string }>
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

const DAYS_OF_WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function DoctorSchedulePage({ searchParams }: PageProps) {
  const params = use(searchParams)
  const doctorId = params.id
  const supabase = createClient()
  const router = useRouter()
  const { toast } = useToast()

  // Selectors
  const [doctors, setDoctors] = useState<DoctorOption[]>([])
  const [selectedDocId, setSelectedDocId] = useState<string>(doctorId || '')
  
  // Calendar Month/Year state
  const [currentYear, setCurrentYear] = useState<number>(2026)
  const [currentMonth, setCurrentMonth] = useState<number>(6) // July (0-indexed: 6)

  // Booking states
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(false)

  // Load doctors list
  useEffect(() => {
    async function loadDoctors() {
      const { data } = await (supabase as any).from('doctor_profiles').select('id, full_name, specialty').order('full_name')
      setDoctors(data || [])
    }
    loadDoctors()
  }, [])

  // Sync selected doctor from query param
  useEffect(() => {
    if (doctorId) {
      setSelectedDocId(doctorId)
    }
  }, [doctorId])

  // Fetch bookings for the selected doctor
  const fetchBookings = useCallback(async (id: string) => {
    setLoading(true)
    try {
      const startOfMonthStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-01`
      const endOfMonthStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-31` // Postgres handles date range checks safely

      const { data: bookData } = await (supabase as any)
        .from('bookings')
        .select('id, patient_id, appointment_date, appointment_time, status')
        .eq('provider_id', id)
        .gte('appointment_date', startOfMonthStr)
        .lte('appointment_date', endOfMonthStr)
        .order('appointment_time', { ascending: true })

      if (bookData && bookData.length > 0) {
        // Fetch patient profiles
        const patientIds = Array.from(new Set(bookData.map((b: any) => b.patient_id)))
        const { data: profiles } = await (supabase as any)
          .from('profiles')
          .select('id, full_name')
          .in('id', patientIds)

        const patientMap: Record<string, string> = {}
        profiles?.forEach((p: any) => {
          patientMap[p.id] = p.full_name || 'Patient'
        })

        setBookings(
          bookData.map((b: any) => ({
            id: b.id,
            patient_name: patientMap[b.patient_id] || 'Seeded Patient',
            appointment_date: b.appointment_date,
            appointment_time: b.appointment_time,
            status: b.status,
          }))
        )
      } else {
        setBookings([])
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [currentYear, currentMonth])

  useEffect(() => {
    if (selectedDocId) {
      fetchBookings(selectedDocId)
    } else {
      setBookings([])
    }
  }, [selectedDocId, fetchBookings])

  const handleDocChange = (id: string) => {
    setSelectedDocId(id)
    if (id) {
      router.push(`/admin/doctors/schedule?id=${id}`)
    } else {
      router.push('/admin/doctors/schedule')
    }
  }

  // Navigation handlers
  const prevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11)
      setCurrentYear(prev => prev - 1)
    } else {
      setCurrentMonth(prev => prev - 1)
    }
  }

  const nextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0)
      setCurrentYear(prev => prev + 1)
    } else {
      setCurrentMonth(prev => prev + 1)
    }
  }

  // Calendar days generation
  const daysInMonth = (() => {
    const firstDay = new Date(currentYear, currentMonth, 1).getDay()
    const numDays = new Date(currentYear, currentMonth + 1, 0).getDate()
    
    const days: (Date | null)[] = []
    
    // Fill leading empty slots
    for (let i = 0; i < firstDay; i++) {
      days.push(null)
    }
    
    // Fill actual days
    for (let i = 1; i <= numDays; i++) {
      days.push(new Date(currentYear, currentMonth, i))
    }
    
    return days
  })()

  // Find bookings matching a specific date
  const getBookingsForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0]
    return bookings.filter(b => b.appointment_date === dateStr)
  }

  const activeDocName = doctors.find(d => d.id === selectedDocId)?.full_name || 'Select Doctor'

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 className="page-title">Doctor Appointment Schedules 🗓️</h2>
          <p className="page-subtitle">Track, view, and audit individual doctor monthly booking slots.</p>
        </div>

        <div style={{ minWidth: '220px' }}>
          <select
            className="select"
            value={selectedDocId}
            onChange={e => handleDocChange(e.target.value)}
            style={{ fontWeight: 600 }}
          >
            <option value="">Select Doctor...</option>
            {doctors.map(d => (
              <option key={d.id} value={d.id}>{d.full_name} ({d.specialty})</option>
            ))}
          </select>
        </div>
      </div>

      {!selectedDocId ? (
        <div className="card" style={{ padding: '40px', textAlign: 'center' }}>
          <Calendar size={48} style={{ color: 'var(--color-primary)', opacity: 0.5, margin: '0 auto 16px' }} />
          <h3 className="card-title" style={{ marginBottom: '8px' }}>No Doctor Selected</h3>
          <p className="text-muted" style={{ fontSize: '0.875rem', maxWidth: '400px', margin: '0 auto 16px' }}>
            Choose a doctor from the selector to view their detailed clinical schedules and slots calendar for the month.
          </p>
          <Link href="/admin/doctors" className="btn btn-outline btn-sm">
            View All Doctors
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Calendar Header with Controls */}
          <div className="card" style={{ padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span className="badge badge-success" style={{ textTransform: 'uppercase', fontSize: '0.6875rem' }}>Schedule Active</span>
              <h3 className="font-heading" style={{ fontSize: '1.25rem', margin: 0 }}>{activeDocName}</h3>
            </div>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <button className="btn btn-ghost" onClick={prevMonth} style={{ padding: '6px' }}>
                <ChevronLeft size={20} />
              </button>
              <span style={{ fontSize: '1.125rem', fontWeight: 700, fontFamily: 'var(--font-heading)', minWidth: '130px', textAlign: 'center' }}>
                {MONTHS[currentMonth]} {currentYear}
              </span>
              <button className="btn btn-ghost" onClick={nextMonth} style={{ padding: '6px' }}>
                <ChevronRight size={20} />
              </button>
            </div>
          </div>

          {/* Calendar Grid */}
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            {/* Weekdays header */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              background: 'var(--color-surface-2)',
              borderBottom: '1px solid var(--color-border-light)',
              textAlign: 'center',
              fontWeight: 600,
              fontSize: '0.8125rem',
              color: 'var(--color-text-muted)',
              padding: '10px 0'
            }}>
              {DAYS_OF_WEEK.map(d => (
                <div key={d}>{d}</div>
              ))}
            </div>

            {/* Calendar Cells */}
            {loading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '100px' }}>
                <span className="spinner" />
              </div>
            ) : (
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, 1fr)',
                gridAutoRows: '120px',
                background: 'var(--color-border-light)',
                gap: '1px'
              }}>
                {daysInMonth.map((day, idx) => {
                  if (!day) {
                    return <div key={`empty-${idx}`} style={{ background: '#FCFAFA' }} />
                  }

                  const dayBookings = getBookingsForDate(day)
                  const dayNum = day.getDate()
                  const isToday = new Date().toDateString() === day.toDateString()

                  return (
                    <div
                      key={day.toISOString()}
                      style={{
                        background: '#ffffff',
                        padding: '8px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px',
                        overflowY: 'auto'
                      }}
                    >
                      {/* Day number */}
                      <span style={{
                        fontSize: '0.8125rem',
                        fontWeight: 700,
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: isToday ? 'var(--color-primary)' : 'transparent',
                        color: isToday ? '#fff' : 'var(--color-text)',
                        alignSelf: 'flex-start'
                      }}>
                        {dayNum}
                      </span>

                      {/* Day Bookings List */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', flex: 1 }}>
                        {dayBookings.map(b => {
                          const isConfirmed = b.status === 'confirmed'
                          return (
                            <div
                              key={b.id}
                              style={{
                                fontSize: '0.6875rem',
                                padding: '3px 6px',
                                borderRadius: '4px',
                                background: isConfirmed ? 'var(--color-primary-light)' : 'var(--color-accent-light)',
                                borderLeft: `3px solid ${isConfirmed ? 'var(--color-primary)' : 'var(--color-accent)'}`,
                                color: 'var(--color-text)',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '1px'
                              }}
                            >
                              <span style={{ fontWeight: 700 }}>{b.appointment_time}</span>
                              <span style={{
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis'
                              }}>{b.patient_name}</span>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
