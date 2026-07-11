'use client'

import { useState, useEffect, useCallback, use } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Calendar, User, Clock, ShoppingBag, Heart, FileText, ArrowRight, Mail } from 'lucide-react'

interface PatientProfile {
  id: string
  full_name: string
  email: string
  created_at: string
}

interface Booking {
  id: string
  provider_name: string
  booking_type: string
  appointment_date: string
  appointment_time: string
  status: string
  fee: number
}

interface DietAssessment {
  id: string
  created_at: string
  goal: string
  ayurvedic_dosha: string
  bmi: number
  calories: number
}

interface Order {
  id: string
  created_at: string
  total_amount: number
  status: string
  items: { name: string; quantity: number }[]
}

interface PageProps {
  searchParams: Promise<{ id?: string }>
}

export default function PatientDetailsPage({ searchParams }: PageProps) {
  const params = use(searchParams)
  const patientId = params.id
  const supabase = createClient()
  const router = useRouter()

  const [patientsList, setPatientsList] = useState<{ id: string; full_name: string }[]>([])
  const [selectedPatId, setSelectedPatId] = useState<string>(patientId || '')
  
  // Patient details state
  const [patient, setPatient] = useState<PatientProfile | null>(null)
  const [bookings, setBookings] = useState<Booking[]>([])
  const [assessments, setAssessments] = useState<DietAssessment[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  // Fetch patients list
  useEffect(() => {
    async function loadPatients() {
      const { data } = await (supabase as any).from('profiles').select('id, full_name').eq('role', 'patient').order('full_name')
      setPatientsList(data || [])
    }
    loadPatients()
  }, [])

  // Sync state with URL parameter
  useEffect(() => {
    if (patientId) {
      setSelectedPatId(patientId)
    }
  }, [patientId])

  const fetchPatientDetails = useCallback(async (id: string) => {
    setLoading(true)
    try {
      // 1. Fetch Profile
      const { data: profileData, error: profileErr } = await (supabase as any)
        .from('profiles')
        .select('*')
        .eq('id', id)
        .single()

      if (profileErr || !profileData) {
        setPatient(null)
        setBookings([])
        setAssessments([])
        setOrders([])
        return
      }

      setPatient(profileData)

      // 2. Fetch Bookings and resolve provider names
      const { data: bookData } = await (supabase as any)
        .from('bookings')
        .select('id, provider_id, booking_type, appointment_date, appointment_time, status, consultation_fee')
        .eq('patient_id', id)
        .order('appointment_date', { ascending: false })

      if (bookData && bookData.length > 0) {
        const providerIds = Array.from(new Set(bookData.map((b: any) => b.provider_id)))
        const { data: providerProfiles } = await (supabase as any)
          .from('profiles')
          .select('id, full_name')
          .in('id', providerIds)

        const providerMap: Record<string, string> = {}
        providerProfiles?.forEach((p: any) => {
          providerMap[p.id] = p.full_name || 'Provider'
        })

        setBookings(
          bookData.map((b: any) => ({
            id: b.id,
            provider_name: providerMap[b.provider_id] || 'Expert / Doctor',
            booking_type: b.booking_type,
            appointment_date: b.appointment_date,
            appointment_time: b.appointment_time,
            status: b.status,
            fee: parseFloat(b.consultation_fee || 0),
          }))
        )
      } else {
        setBookings([])
      }

      // 3. Fetch Diet Assessments
      const { data: assessData } = await (supabase as any)
        .from('diet_assessments')
        .select('id, created_at, goal, ayurvedic_dosha, generated_plan')
        .eq('user_id', id)
        .order('created_at', { ascending: false })

      setAssessments(
        (assessData || []).map((a: any) => ({
          id: a.id,
          created_at: a.created_at,
          goal: a.goal,
          ayurvedic_dosha: a.ayurvedic_dosha,
          bmi: a.generated_plan?.bmi || 0,
          calories: a.generated_plan?.calories || 0,
        }))
      )

      // 4. Fetch Order History
      const { data: ordData } = await (supabase as any)
        .from('orders')
        .select('id, created_at, total_amount, status, items')
        .eq('user_id', id)
        .order('created_at', { ascending: false })

      setOrders(
        (ordData || []).map((o: any) => ({
          id: o.id,
          created_at: o.created_at,
          total_amount: parseFloat(o.total_amount || 0),
          status: o.status,
          items: (o.items || []).map((item: any) => ({
            name: item.name || 'Medicine Item',
            quantity: item.quantity || 1,
          })),
        }))
      )

    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (selectedPatId) {
      fetchPatientDetails(selectedPatId)
    } else {
      setLoading(false)
    }
  }, [selectedPatId, fetchPatientDetails])

  const handleSelectorChange = (id: string) => {
    setSelectedPatId(id)
    if (id) {
      router.push(`/admin/patients/details?id=${id}`)
    } else {
      router.push('/admin/patients/details')
    }
  }

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 className="page-title">Patient Details & History</h2>
          <p className="page-subtitle">Platform-wide overview of a patient's bookings, diet plans, and medicine purchases.</p>
        </div>

        <div style={{ minWidth: '220px' }}>
          <select
            className="select"
            value={selectedPatId}
            onChange={e => handleSelectorChange(e.target.value)}
            style={{ fontWeight: 600 }}
          >
            <option value="">Select Patient...</option>
            {patientsList.map(p => (
              <option key={p.id} value={p.id}>{p.full_name || p.id.substring(0, 8)}</option>
            ))}
          </select>
        </div>
      </div>

      {!selectedPatId ? (
        <div className="card" style={{ padding: '40px', textAlign: 'center' }}>
          <User size={48} style={{ color: 'var(--color-primary)', opacity: 0.5, margin: '0 auto 16px' }} />
          <h3 className="card-title" style={{ marginBottom: '8px' }}>No Patient Selected</h3>
          <p className="text-muted" style={{ fontSize: '0.875rem', maxWidth: '400px', margin: '0 auto 16px' }}>
            Please select a patient from the top-right dropdown menu to audit their platform history logs.
          </p>
          <Link href="/admin/patients" className="btn btn-outline btn-sm">
            View All Patients
          </Link>
        </div>
      ) : loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px' }}>
          <span className="spinner" />
        </div>
      ) : !patient ? (
        <div className="card" style={{ padding: '30px', textAlign: 'center' }}>
          <p className="text-muted">Patient profile details not found in database.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Header Row */}
          <div className="card" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', gap: '24px', alignItems: 'center' }}>
              <div style={{
                width: '64px', height: '64px', borderRadius: '50%',
                background: 'var(--color-primary-light)', color: 'var(--color-primary)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '1.5rem', fontWeight: 700, flexShrink: 0
              }}>
                {(patient.full_name || 'P')[0].toUpperCase()}
              </div>

              <div>
                <h3 className="font-heading" style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>
                  {patient.full_name || 'Anonymous Patient'}
                </h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginTop: '6px', fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Mail size={14} /> {patient.email}
                  </span>
                  <span>•</span>
                  <span>Joined: {new Date(patient.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Grid section split: Left bookings, right order / diet plans */}
          <div className="grid-2" style={{ alignItems: 'flex-start' }}>
            {/* Left bookings */}
            <div className="card">
              <div className="card-header"><span className="card-title">Consultation History ({bookings.length})</span></div>
              <div className="card-body">
                {bookings.length === 0 ? (
                  <div className="empty-state">
                    <Calendar size={32} className="empty-state-icon" />
                    <p className="empty-state-text">No consultations booked yet.</p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {bookings.map(b => (
                      <div key={b.id} style={{
                        padding: '12px 14px',
                        border: '1.2px solid var(--color-border-light)',
                        borderRadius: 'var(--radius-md)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        background: '#FFF'
                      }}>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{b.provider_name}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                            {new Date(b.appointment_date).toLocaleDateString()} @ {b.appointment_time} ({b.booking_type})
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <span className={`badge ${b.status === 'confirmed' ? 'badge-success' : b.status === 'pending' ? 'badge-warning' : 'badge-default'}`} style={{ fontSize: '0.6875rem' }}>
                            {b.status}
                          </span>
                          <div style={{ fontSize: '0.75rem', color: 'var(--color-primary-dark)', fontWeight: 600, marginTop: '2px' }}>₹{b.fee}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right: Diet Plans & Orders */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {/* Diet plans */}
              <div className="card">
                <div className="card-header"><span className="card-title">AI Diet Assessments ({assessments.length})</span></div>
                <div className="card-body">
                  {assessments.length === 0 ? (
                    <div className="empty-state">
                      <Heart size={32} className="empty-state-icon" />
                      <p className="empty-state-text">No diet assessments completed.</p>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {assessments.map(a => (
                        <div key={a.id} style={{
                          padding: '10px 14px',
                          background: 'var(--color-surface-2)',
                          borderRadius: 'var(--radius-md)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: '0.8125rem', textTransform: 'uppercase' }}>
                              {a.goal.replace('_', ' ')}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                              Dosha: {a.ayurvedic_dosha.toUpperCase()} | BMI: {a.bmi} | {a.calories} kcal
                            </div>
                          </div>
                          <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                            {new Date(a.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Order history */}
              <div className="card">
                <div className="card-header"><span className="card-title">Medicine Store Orders ({orders.length})</span></div>
                <div className="card-body">
                  {orders.length === 0 ? (
                    <div className="empty-state">
                      <ShoppingBag size={32} className="empty-state-icon" />
                      <p className="empty-state-text">No store purchases logged.</p>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {orders.map(o => (
                        <div key={o.id} style={{
                          padding: '12px 14px',
                          border: '1.2px solid var(--color-border-light)',
                          borderRadius: 'var(--radius-md)',
                          background: '#fff'
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', fontWeight: 600 }}>
                            <span>Order #{o.id.substring(0, 8).toUpperCase()}</span>
                            <span className="badge badge-info" style={{ fontSize: '0.6875rem' }}>{o.status}</span>
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', margin: '4px 0' }}>
                            {o.items.map(i => `${i.name} (x${i.quantity})`).join(', ')}
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', marginTop: '6px', paddingTop: '6px', borderTop: '1px solid var(--color-border-light)' }}>
                            <span style={{ color: 'var(--color-text-muted)' }}>{new Date(o.created_at).toLocaleDateString()}</span>
                            <strong style={{ color: 'var(--color-primary-dark)', fontSize: '0.8125rem' }}>₹{o.total_amount}</strong>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
