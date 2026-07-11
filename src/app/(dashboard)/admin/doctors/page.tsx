'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { CheckCircle, XCircle, Clock } from 'lucide-react'

interface DoctorRow {
  id: string
  full_name: string
  specialty: string
  years_experience: number
  consultation_fee: number
  verification_status: 'pending' | 'verified' | 'rejected'
  created_at: string
}

export default function AdminDoctorsPage() {
  const supabase = createClient()
  const [doctors, setDoctors] = useState<DoctorRow[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)

  const fetchDoctors = useCallback(async () => {
    setLoading(true)
    const { data } = await (supabase as any).from('doctor_profiles').select('*').order('created_at', { ascending: false })
    setDoctors(data || [])
    setLoading(false)
  }, [])

  useEffect(() => { fetchDoctors() }, [fetchDoctors])

  async function updateStatus(id: string, status: 'verified' | 'rejected') {
    setUpdating(id)
    await (supabase as any)
      .from('doctor_profiles')
      .update({ verification_status: status })
      .eq('id', id)
    setDoctors(prev => prev.map(d => d.id === id ? { ...d, verification_status: status } : d))
    setUpdating(null)
  }

  const statusBadge = (s: string) => {
    if (s === 'verified')
      return <span className="badge badge-success">Verified</span>
    if (s === 'rejected')
      return <span className="badge badge-default" style={{ background: 'rgba(107,114,128,0.12)', color: '#6B7280' }}>Rejected</span>
    return <span className="badge badge-warning">Pending</span>
  }

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Doctors Management 🩺</h2>
        <p className="page-subtitle">Review and verify doctor credentials across the platform.</p>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">All Registered Doctors ({doctors.length})</span>
        </div>
        <div className="card-body">
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
              <span className="spinner" />
            </div>
          ) : doctors.length === 0 ? (
            <div className="empty-state"><p className="empty-state-text">No doctors registered yet.</p></div>
          ) : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Specialty</th>
                    <th>Experience</th>
                    <th>Fee</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {doctors.map(doc => (
                    <tr key={doc.id}>
                      <td style={{ fontWeight: 600 }}>
                        <Link href={`/admin/doctors/details?id=${doc.id}`} style={{ color: 'var(--color-primary)', textDecoration: 'none' }} onMouseEnter={e => (e.currentTarget as HTMLElement).style.textDecoration = 'underline'} onMouseLeave={e => (e.currentTarget as HTMLElement).style.textDecoration = 'none'}>
                          {doc.full_name}
                        </Link>
                      </td>
                      <td>{doc.specialty}</td>
                      <td>{doc.years_experience} yrs</td>
                      <td>₹{doc.consultation_fee}</td>
                      <td>{statusBadge(doc.verification_status)}</td>
                      <td>
                        {doc.verification_status === 'pending' ? (
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              disabled={updating === doc.id}
                              onClick={() => updateStatus(doc.id, 'verified')}
                              className="btn btn-primary btn-sm"
                              style={{ display: 'flex', alignItems: 'center', gap: '5px' }}
                            >
                              <CheckCircle size={14} /> Approve
                            </button>
                            <button
                              disabled={updating === doc.id}
                              onClick={() => updateStatus(doc.id, 'rejected')}
                              className="btn btn-outline btn-sm"
                              style={{ display: 'flex', alignItems: 'center', gap: '5px', borderColor: '#6B7280', color: '#6B7280' }}
                            >
                              <XCircle size={14} /> Reject
                            </button>
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Clock size={13} /> {doc.verification_status === 'verified' ? 'Approved' : 'Rejected'}
                          </span>
                        )}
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
