'use client'

import { useState, useEffect, useCallback, use } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { CheckCircle, XCircle, Clock, Calendar, Shield, Award, User, DollarSign } from 'lucide-react'
import { useToast } from '@/contexts/ToastContext'

const DOCTOR_PHOTOS = [
  '/images/doctors/doc1.jpg',
  '/images/doctors/doc2.jpg',
  '/images/doctors/doc3.jpg',
  '/images/doctors/doc4.jpg',
  '/images/doctors/doc5.jpg',
  '/images/doctors/doc6.jpg',
  '/images/doctors/doc7.jpg',
  '/images/doctors/doc8.jpg',
]

interface DoctorProfile {
  id: string
  full_name: string
  specialty: string
  qualifications: string[]
  license_number: string
  years_experience: number
  bio: string
  consultation_fee: number
  available_days: string[]
  verification_status: 'pending' | 'verified' | 'rejected'
  created_at: string
}

interface Booking {
  id: string
  patient_name: string
  appointment_date: string
  appointment_time: string
  status: string
  consultation_fee: number
}

interface PageProps {
  searchParams: Promise<{ id?: string }>
}

export default function DoctorDetailsPage({ searchParams }: PageProps) {
  const params = use(searchParams)
  const doctorId = params.id
  const supabase = createClient()
  const { toast } = useToast()
  const router = useRouter()

  const [doctorsList, setDoctorsList] = useState<{ id: string; full_name: string }[]>([])
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(doctorId || '')
  const [doctor, setDoctor] = useState<DoctorProfile | null>(null)
  const [bookings, setBookings] = useState<Booking[]>(null as any)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)

  // Fetch doctors list for the dropdown selector
  useEffect(() => {
    async function loadList() {
      const { data } = await (supabase as any).from('doctor_profiles').select('id, full_name').order('full_name')
      setDoctorsList(data || [])
    }
    loadList()
  }, [])

  // Update selected doctor state if param changes
  useEffect(() => {
    if (doctorId) {
      setSelectedDoctorId(doctorId)
    }
  }, [doctorId])

  const fetchDoctorDetails = useCallback(async (id: string) => {
    setLoading(true)
    try {
      // Fetch Doctor profile
      const { data: docData, error: docErr } = await (supabase as any)
        .from('doctor_profiles')
        .select('*')
        .eq('id', id)
        .single()

      if (docErr || !docData) {
        setDoctor(null)
        setBookings([])
        return
      }

      setDoctor(docData)

      // Fetch Doctor bookings with patient name joins
      const { data: bookData } = await (supabase as any)
        .from('bookings')
        .select('id, patient_id, appointment_date, appointment_time, status, consultation_fee')
        .eq('provider_id', id)
        .order('appointment_date', { ascending: false })

      if (bookData && bookData.length > 0) {
        // Fetch patient profiles to map names
        const patientIds = Array.from(new Set(bookData.map((b: any) => b.patient_id)))
        const { data: patientProfiles } = await (supabase as any)
          .from('profiles')
          .select('id, full_name')
          .in('id', patientIds)

        const patientNameMap: Record<string, string> = {}
        patientProfiles?.forEach((p: any) => {
          patientNameMap[p.id] = p.full_name || 'Patient'
        })

        setBookings(
          bookData.map((b: any) => ({
            id: b.id,
            patient_name: patientNameMap[b.patient_id] || 'Seeded Patient',
            appointment_date: b.appointment_date,
            appointment_time: b.appointment_time,
            status: b.status,
            consultation_fee: parseFloat(b.consultation_fee || 0),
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
  }, [])

  useEffect(() => {
    if (selectedDoctorId) {
      fetchDoctorDetails(selectedDoctorId)
    } else {
      setLoading(false)
    }
  }, [selectedDoctorId, fetchDoctorDetails])

  async function handleStatusChange(status: 'verified' | 'rejected' | 'pending') {
    if (!doctor) return
    setUpdating(true)
    try {
      const { error } = await (supabase as any)
        .from('doctor_profiles')
        .update({ verification_status: status })
        .eq('id', doctor.id)

      if (error) throw error

      setDoctor(prev => prev ? { ...prev, verification_status: status } : null)
      toast('success', 'Status Updated', `Doctor status set to ${status}.`)
    } catch (e: any) {
      toast('error', 'Update Failed', e.message)
    } finally {
      setUpdating(false)
    }
  }

  const handleSelectorChange = (id: string) => {
    setSelectedDoctorId(id)
    if (id) {
      router.push(`/admin/doctors/details?id=${id}`)
    } else {
      router.push('/admin/doctors/details')
    }
  }

  // Visual status badge
  const statusBadge = (s: string) => {
    if (s === 'verified')
      return <span className="badge badge-success">Verified</span>
    if (s === 'rejected')
      return <span className="badge badge-default" style={{ background: 'rgba(217,165,74,0.15)', color: '#D9A54A' }}>Rejected</span>
    return <span className="badge badge-warning">Pending Review</span>
  }

  // Dynamic photos
  const docIdx = doctorsList.findIndex(d => d.id === selectedDoctorId)
  const photoSrc = docIdx !== -1 ? DOCTOR_PHOTOS[docIdx % DOCTOR_PHOTOS.length] : DOCTOR_PHOTOS[0]

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 className="page-title">Doctor Details & Vetting</h2>
          <p className="page-subtitle">Drill-down view of doctor qualifications, schedule, and platforms logs.</p>
        </div>
        {/* Dropdown selector */}
        <div style={{ minWidth: '220px' }}>
          <select
            className="select"
            value={selectedDoctorId}
            onChange={e => handleSelectorChange(e.target.value)}
            style={{ fontWeight: 600 }}
          >
            <option value="">Select Doctor...</option>
            {doctorsList.map(d => (
              <option key={d.id} value={d.id}>{d.full_name}</option>
            ))}
          </select>
        </div>
      </div>

      {!selectedDoctorId ? (
        <div className="card" style={{ padding: '40px', textAlign: 'center' }}>
          <User size={48} style={{ color: 'var(--color-primary)', opacity: 0.5, margin: '0 auto 16px' }} />
          <h3 className="card-title" style={{ marginBottom: '8px' }}>No Doctor Selected</h3>
          <p className="text-muted" style={{ fontSize: '0.875rem', maxWidth: '400px', margin: '0 auto 16px' }}>
            Please select a doctor from the top-right dropdown menu to view their detailed profile, verified status, and bookings.
          </p>
          <Link href="/admin/doctors" className="btn btn-outline btn-sm">
            View All Doctors
          </Link>
        </div>
      ) : loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px' }}>
          <span className="spinner" />
        </div>
      ) : !doctor ? (
        <div className="card" style={{ padding: '30px', textAlign: 'center' }}>
          <p className="text-muted">Doctor profile details not found in database.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {/* Header Row */}
          <div className="card" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
              {/* Profile Image */}
              <div style={{ width: '100px', height: '100px', borderRadius: '50%', overflow: 'hidden', flexShrink: 0, border: '3px solid var(--color-border-light)' }}>
                <img
                  src={photoSrc}
                  alt={doctor.full_name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>

              {/* Title & Metadata */}
              <div style={{ flex: 1, minWidth: '250px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <h3 className="font-heading" style={{ fontSize: '1.75rem', fontWeight: 700, margin: 0 }}>{doctor.full_name}</h3>
                  {statusBadge(doctor.verification_status)}
                </div>
                <p style={{ fontSize: '1.0625rem', color: 'var(--color-primary-dark)', fontWeight: 600, marginTop: '4px', marginBottom: '12px' }}>
                  {doctor.specialty}
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', fontSize: '0.875rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-text-muted)' }}>
                    <Award size={16} />
                    <span><strong>Experience:</strong> {doctor.years_experience} Years</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-text-muted)' }}>
                    <DollarSign size={16} />
                    <span><strong>Fee:</strong> ₹{doctor.consultation_fee} per session</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-text-muted)' }}>
                    <Shield size={16} />
                    <span><strong>License:</strong> {doctor.license_number || 'Pending'}</span>
                  </div>
                </div>
              </div>

              {/* Approve/Reject Verification Box */}
              <div style={{
                background: 'var(--color-surface-2)',
                padding: '16px',
                borderRadius: 'var(--radius-lg)',
                minWidth: '220px',
                border: '1.5px dashed var(--color-border)'
              }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-text-muted)', marginBottom: '10px', letterSpacing: '0.05em' }}>
                  Verification Status
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <button
                    disabled={updating || doctor.verification_status === 'verified'}
                    onClick={() => handleStatusChange('verified')}
                    className="btn btn-primary btn-sm"
                    style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                  >
                    <CheckCircle size={14} /> Approve Doctor
                  </button>
                  <button
                    disabled={updating || doctor.verification_status === 'rejected'}
                    onClick={() => handleStatusChange('rejected')}
                    className="btn btn-outline btn-sm"
                    style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', borderColor: '#D9A441', color: '#D9A441' }}
                  >
                    <XCircle size={14} /> Reject Doctor
                  </button>
                  {doctor.verification_status !== 'pending' && (
                    <button
                      disabled={updating}
                      onClick={() => handleStatusChange('pending')}
                      className="btn btn-ghost btn-sm"
                      style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', textDecoration: 'underline' }}
                    >
                      Reset status to pending
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Quick Stats Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
            <div className="card" style={{ padding: '16px' }}>
              <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>Qualifications</div>
              <div style={{ fontWeight: 600, marginTop: '4px', fontSize: '0.9375rem' }}>
                {doctor.qualifications && doctor.qualifications.length > 0 ? doctor.qualifications.join(', ') : 'Not Specified'}
              </div>
            </div>
            <div className="card" style={{ padding: '16px' }}>
              <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>Available Days</div>
              <div style={{ fontWeight: 600, marginTop: '4px', fontSize: '0.9375rem' }}>
                {doctor.available_days && doctor.available_days.length > 0 ? doctor.available_days.join(', ') : 'Not Specified'}
              </div>
            </div>
            <div className="card" style={{ padding: '16px' }}>
              <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>Quick Actions</div>
              <div style={{ display: 'flex', gap: '12px', marginTop: '6px' }}>
                <Link href={`/admin/doctors/schedule?id=${doctor.id}`} style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--color-primary)', textDecoration: 'underline' }}>
                  View Schedule Calendar
                </Link>
              </div>
            </div>
          </div>

          {/* Bio card */}
          <div className="card">
            <div className="card-header"><span className="card-title">Professional Bio</span></div>
            <div className="card-body">
              <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--color-text-muted)', lineHeight: 1.6 }}>
                {doctor.bio || 'No biography written yet.'}
              </p>
            </div>
          </div>

          {/* Booking History */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Booking History ({bookings?.length || 0})</span>
            </div>
            <div className="card-body">
              {bookings === null ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: '20px' }}><span className="spinner" /></div>
              ) : bookings.length === 0 ? (
                <div className="empty-state" style={{ padding: '20px' }}>
                  <Calendar size={36} className="empty-state-icon" />
                  <p className="empty-state-title">No bookings registered</p>
                  <p className="empty-state-text">There are no consultations booked with this doctor yet.</p>
                </div>
              ) : (
                <div className="table-wrapper">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Time</th>
                        <th>Patient</th>
                        <th>Fee Paid</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bookings.map(b => (
                        <tr key={b.id}>
                          <td style={{ fontWeight: 600 }}>{new Date(b.appointment_date).toLocaleDateString()}</td>
                          <td>{b.appointment_time}</td>
                          <td>{b.patient_name}</td>
                          <td>₹{b.consultation_fee}</td>
                          <td>
                            <span className={`badge ${b.status === 'confirmed' ? 'badge-success' : b.status === 'pending' ? 'badge-warning' : 'badge-default'}`}>
                              {b.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
