'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Calendar, Users, Clock, AlertTriangle, ChevronRight, Check } from 'lucide-react'
import { DashboardHeroBanner } from '@/components/layout/DashboardHeroBanner'

export default function DoctorDashboardPage() {
  const supabase = createClient()

  const [loading, setLoading] = useState(true)
  const [doctorProfile, setDoctorProfile] = useState<any>(null)
  const [stats, setStats] = useState({
    todayCount: 0,
    totalPatients: 0,
    pendingRequests: 0
  })
  const [appointments, setAppointments] = useState<any[]>([])

  const todayStr = new Date().toISOString().split('T')[0]

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        fetchDoctorData(user.id)
      }
    })
  }, [])

  async function fetchDoctorData(userId: string) {
    setLoading(true)
    try {
      // 1. Fetch doctor credentials
      const { data: dData } = await ((supabase as any).from('doctor_profiles') as any)
        .select('*')
        .eq('id', userId)
        .single()
      
      setDoctorProfile(dData)

      if (dData) {
        // 2. Fetch all bookings for this provider
        const { data: bData } = await ((supabase as any).from('bookings') as any)
          .select('*')
          .eq('provider_id', userId)
          .order('appointment_date', { ascending: true })
          .order('appointment_time', { ascending: true })

        const list = bData || []
        setAppointments(list)

        // Calculate stats
        const todayCount = list.filter((b: any) => b.appointment_date === todayStr && b.status !== 'cancelled').length
        const totalPatients = new Set(list.map((b: any) => b.patient_id)).size
        const pendingRequests = list.filter((b: any) => b.status === 'pending').length

        setStats({ todayCount, totalPatients, pendingRequests })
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

  if (!doctorProfile) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <div className="empty-state">
          <Clock size={48} className="empty-state-icon" />
          <h3 className="empty-state-title">Welcome Doctor! 🌿</h3>
          <p className="empty-state-text">Please complete your credential registration to get verified and start accepting bookings.</p>
          <Link href="/doctor/onboarding" className="btn btn-primary" style={{ marginTop: '16px' }}>
            Complete Profile Onboarding
          </Link>
        </div>
      </div>
    )
  }

  const isPending = doctorProfile.verification_status === 'pending'

  return (
    <div>
      <DashboardHeroBanner role="doctor" />
      <div className="page-header">
        <h2 className="page-title">Doctor Workspace Dashboard 🩺</h2>
        <p className="page-subtitle">Manage upcoming telemedicine sessions, prescriptions and patient records.</p>
      </div>

      {isPending && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '16px 20px',
          background: 'var(--color-accent-light)',
          border: '1.5px dashed var(--color-accent)',
          borderRadius: 'var(--radius-lg)',
          marginBottom: '24px',
          color: 'var(--color-accent-dark)',
          fontWeight: 500,
          fontSize: '0.9375rem'
        }}>
          <AlertTriangle size={20} />
          <div>
            <strong>Profile Under Review:</strong> Your medical credentials are currently being verified by the administrator. 
            You will not appear in the patients&apos; search registry until review completes.
          </div>
        </div>
      )}

      {/* Stats Row */}
      <div className="grid-3" style={{ marginBottom: '24px' }}>
        <div className="stat-card">
          <div className="stat-card-icon green"><Calendar size={20} /></div>
          <div className="stat-card-value">{stats.todayCount}</div>
          <div className="stat-card-label">Today&apos;s Appointments</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon teal"><Users size={20} /></div>
          <div className="stat-card-value">{stats.totalPatients}</div>
          <div className="stat-card-label">Total Patients Managed</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon amber"><Clock size={20} /></div>
          <div className="stat-card-value">{stats.pendingRequests}</div>
          <div className="stat-card-label">Pending Booking Confirmations</div>
        </div>
      </div>

      {/* Appointments List */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">Upcoming Patient Schedule</span>
          <Link href="/doctor/calendar" style={{ fontSize: '0.8125rem', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
            View Full Calendar <ChevronRight size={14} />
          </Link>
        </div>
        <div className="card-body">
          {appointments.length === 0 ? (
            <div className="empty-state" style={{ padding: '24px' }}>
              <p className="empty-state-text">No appointments found in your schedule.</p>
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Time Slot</th>
                    <th>Patient ID</th>
                    <th>Status</th>
                    <th>Consultation Fee</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.slice(0, 5).map((app: any) => (
                    <tr key={app.id}>
                      <td>{new Date(app.appointment_date).toLocaleDateString()}</td>
                      <td>{app.appointment_time}</td>
                      <td style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>{app.patient_id.substring(0, 8)}...</td>
                      <td>
                        <span className={`badge ${
                          app.status === 'confirmed' ? 'badge-success' : 
                          app.status === 'pending' ? 'badge-warning' : 
                          app.status === 'completed' ? 'badge-info' : 'badge-default'
                        }`}>
                          {app.status}
                        </span>
                      </td>
                      <td>₹{app.consultation_fee}</td>
                      <td>
                        <Link href="/doctor/calendar" className="btn btn-outline btn-sm">
                          Manage
                        </Link>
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
  )
}
