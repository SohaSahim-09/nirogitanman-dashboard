'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Calendar, Users, Clock, AlertTriangle, ChevronRight, BookOpen } from 'lucide-react'
import { DashboardHeroBanner } from '@/components/layout/DashboardHeroBanner'

export default function ExpertDashboardPage() {
  const supabase = createClient()

  const [loading, setLoading] = useState(true)
  const [expertProfile, setExpertProfile] = useState<any>(null)
  const [stats, setStats] = useState({
    upcomingCount: 0,
    totalClients: 0
  })
  const [sessions, setSessions] = useState<any[]>([])

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        fetchExpertData(user.id)
      }
    })
  }, [])

  async function fetchExpertData(userId: string) {
    setLoading(true)
    try {
      const { data: eData } = await ((supabase as any).from('expert_profiles') as any)
        .select('*')
        .eq('id', userId)
        .single()
      
      setExpertProfile(eData)

      if (eData) {
        // Fetch all bookings for this provider
        const { data: bData } = await ((supabase as any).from('bookings') as any)
          .select('*')
          .eq('provider_id', userId)
          .order('appointment_date', { ascending: true })

        const list = bData || []
        setSessions(list)

        // Calculate stats
        const upcomingCount = list.filter((b: any) => b.status === 'confirmed').length
        const totalClients = new Set(list.map((b: any) => b.patient_id)).size

        setStats({ upcomingCount, totalClients })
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

  if (!expertProfile) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <div className="empty-state">
          <Clock size={48} className="empty-state-icon" />
          <h3 className="empty-state-title">Welcome Expert! 🧘</h3>
          <p className="empty-state-text">Please complete your credential registration to get verified and start coaching clients.</p>
          <Link href="/expert/onboarding" className="btn btn-primary" style={{ marginTop: '16px' }}>
            Complete Profile Onboarding
          </Link>
        </div>
      </div>
    )
  }

  const isPending = expertProfile.verification_status === 'pending'

  return (
    <div>
      <DashboardHeroBanner role="expert" />
      <div className="page-header">
        <h2 className="page-title">Expert Workspace Dashboard 🧘</h2>
        <p className="page-subtitle">Manage client sessions, wellness coaching requests, and content publications.</p>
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
            <strong>Profile Under Review:</strong> Your expert credentials are currently being verified by the administrator. 
            You will not appear in the patients&apos; search registry until review completes.
          </div>
        </div>
      )}

      {/* Stats Row */}
      <div className="grid-2" style={{ marginBottom: '24px' }}>
        <div className="stat-card">
          <div className="stat-card-icon green"><Calendar size={20} /></div>
          <div className="stat-card-value">{stats.upcomingCount}</div>
          <div className="stat-card-label">Confirmed Upcoming Sessions</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon teal"><Users size={20} /></div>
          <div className="stat-card-value">{stats.totalClients}</div>
          <div className="stat-card-label">Total Coaching Clients</div>
        </div>
      </div>

      {/* Quick Actions Grid */}
      <div className="grid-3" style={{ marginBottom: '24px' }}>
        <Link href="/expert/sessions" className="btn btn-outline" style={{ height: '56px', display: 'flex', flexDirection: 'column', gap: '4px', padding: '12px' }}>
          <div style={{ fontWeight: 600 }}>Session Request Queue</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Confirm client bookings</div>
        </Link>
        <Link href="/expert/content" className="btn btn-outline" style={{ height: '56px', display: 'flex', flexDirection: 'column', gap: '4px', padding: '12px' }}>
          <div style={{ fontWeight: 600 }}>Publish Content & Plans</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Share wellness guides</div>
        </Link>
        <Link href="/expert/onboarding" className="btn btn-outline" style={{ height: '56px', display: 'flex', flexDirection: 'column', gap: '4px', padding: '12px' }}>
          <div style={{ fontWeight: 600 }}>Edit Advisor Credentials</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Manage specialty profile</div>
        </Link>
      </div>

      {/* Sessions List */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">Recent Client Registrations</span>
          <Link href="/expert/sessions" style={{ fontSize: '0.8125rem', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
            Manage Sessions <ChevronRight size={14} />
          </Link>
        </div>
        <div className="card-body">
          {sessions.length === 0 ? (
            <div className="empty-state" style={{ padding: '24px' }}>
              <p className="empty-state-text">No wellness coaching sessions registered.</p>
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Time Slot</th>
                    <th>Client ID</th>
                    <th>Status</th>
                    <th>Session Fee</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.slice(0, 5).map((s: any) => (
                    <tr key={s.id}>
                      <td>{new Date(s.appointment_date).toLocaleDateString()}</td>
                      <td>{s.appointment_time}</td>
                      <td style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)' }}>{s.patient_id.substring(0, 8)}...</td>
                      <td>
                        <span className={`badge ${
                          s.status === 'confirmed' ? 'badge-success' : 
                          s.status === 'pending' ? 'badge-warning' : 'badge-default'
                        }`}>
                          {s.status}
                        </span>
                      </td>
                      <td>₹{s.consultation_fee}</td>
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
