'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

interface PatientRow {
  id: string
  full_name: string | null
  email: string
  created_at: string
  bookingCount: number
}

export default function AdminPatientsPage() {
  const supabase = createClient()
  const [patients, setPatients] = useState<PatientRow[]>([])
  const [loading, setLoading] = useState(true)

  const fetchPatients = useCallback(async () => {
    setLoading(true)
    const [profilesRes, bookingsRes] = await Promise.all([
      (supabase as any).from('profiles').select('id, full_name, email, created_at').eq('role', 'patient').order('created_at', { ascending: false }),
      (supabase as any).from('bookings').select('patient_id'),
    ])

    const profilesData: any[] = profilesRes.data || []
    const bookingsData: any[] = bookingsRes.data || []

    // Count bookings per patient
    const bookingCounts: Record<string, number> = {}
    bookingsData.forEach((b: any) => {
      bookingCounts[b.patient_id] = (bookingCounts[b.patient_id] || 0) + 1
    })

    setPatients(profilesData.map((p: any) => ({
      ...p,
      bookingCount: bookingCounts[p.id] || 0,
    })))
    setLoading(false)
  }, [])

  useEffect(() => { fetchPatients() }, [fetchPatients])

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Patients Overview 🌿</h2>
        <p className="page-subtitle">All registered patients on the Nirogitanman platform.</p>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">All Patients ({patients.length})</span>
        </div>
        <div className="card-body">
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
              <span className="spinner" />
            </div>
          ) : patients.length === 0 ? (
            <div className="empty-state"><p className="empty-state-text">No patients registered yet.</p></div>
          ) : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Full Name</th>
                    <th>Email</th>
                    <th>Joined</th>
                    <th>Total Bookings</th>
                  </tr>
                </thead>
                <tbody>
                  {patients.map((p, idx) => (
                    <tr key={p.id}>
                      <td style={{ color: 'var(--color-text-muted)', fontSize: '0.8125rem' }}>{idx + 1}</td>
                      <td style={{ fontWeight: 600 }}>
                        <Link href={`/admin/patients/details?id=${p.id}`} style={{ color: 'var(--color-primary)', textDecoration: 'none' }} onMouseEnter={e => (e.currentTarget as HTMLElement).style.textDecoration = 'underline'} onMouseLeave={e => (e.currentTarget as HTMLElement).style.textDecoration = 'none'}>
                          {p.full_name || '—'}
                        </Link>
                      </td>
                      <td style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>{p.email}</td>
                      <td style={{ fontSize: '0.875rem' }}>
                        {new Date(p.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </td>
                      <td>
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                          minWidth: '28px', height: '24px', borderRadius: '6px',
                          background: p.bookingCount > 0 ? 'rgba(45,74,52,0.12)' : 'rgba(107,114,128,0.08)',
                          color: p.bookingCount > 0 ? '#2D4A34' : '#6B7280',
                          fontSize: '0.8125rem', fontWeight: 700, padding: '0 8px',
                        }}>
                          {p.bookingCount}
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
  )
}
