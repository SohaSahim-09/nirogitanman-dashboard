'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { CheckCircle, XCircle, Clock } from 'lucide-react'

interface ExpertRow {
  id: string
  full_name: string
  expertise_area: string
  years_experience: number
  session_fee: number
  verification_status: 'pending' | 'verified' | 'rejected'
  created_at: string
}

export default function AdminExpertsPage() {
  const supabase = createClient()
  const [experts, setExperts] = useState<ExpertRow[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)

  const fetchExperts = useCallback(async () => {
    setLoading(true)
    const { data } = await (supabase as any).from('expert_profiles').select('*').order('created_at', { ascending: false })
    setExperts(data || [])
    setLoading(false)
  }, [])

  useEffect(() => { fetchExperts() }, [fetchExperts])

  async function updateStatus(id: string, status: 'verified' | 'rejected') {
    setUpdating(id)
    await (supabase as any)
      .from('expert_profiles')
      .update({ verification_status: status })
      .eq('id', id)
    setExperts(prev => prev.map(e => e.id === id ? { ...e, verification_status: status } : e))
    setUpdating(null)
  }

  const statusBadge = (s: string) => {
    if (s === 'verified') return <span className="badge badge-success">Verified</span>
    if (s === 'rejected') return <span className="badge badge-default" style={{ background: 'rgba(107,114,128,0.12)', color: '#6B7280' }}>Rejected</span>
    return <span className="badge badge-warning">Pending</span>
  }

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Experts Management ⭐</h2>
        <p className="page-subtitle">Review and verify wellness expert credentials across the platform.</p>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">All Registered Experts ({experts.length})</span>
        </div>
        <div className="card-body">
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
              <span className="spinner" />
            </div>
          ) : experts.length === 0 ? (
            <div className="empty-state"><p className="empty-state-text">No experts registered yet.</p></div>
          ) : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Expertise Area</th>
                    <th>Experience</th>
                    <th>Session Fee</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {experts.map(exp => (
                    <tr key={exp.id}>
                      <td style={{ fontWeight: 600 }}>
                        <Link href={`/admin/experts/details?id=${exp.id}`} style={{ color: 'var(--color-primary)', textDecoration: 'none' }} onMouseEnter={e => (e.currentTarget as HTMLElement).style.textDecoration = 'underline'} onMouseLeave={e => (e.currentTarget as HTMLElement).style.textDecoration = 'none'}>
                          {exp.full_name}
                        </Link>
                      </td>
                      <td>{exp.expertise_area}</td>
                      <td>{exp.years_experience} yrs</td>
                      <td>₹{exp.session_fee}</td>
                      <td>{statusBadge(exp.verification_status)}</td>
                      <td>
                        {exp.verification_status === 'pending' ? (
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              disabled={updating === exp.id}
                              onClick={() => updateStatus(exp.id, 'verified')}
                              className="btn btn-primary btn-sm"
                              style={{ display: 'flex', alignItems: 'center', gap: '5px' }}
                            >
                              <CheckCircle size={14} /> Approve
                            </button>
                            <button
                              disabled={updating === exp.id}
                              onClick={() => updateStatus(exp.id, 'rejected')}
                              className="btn btn-outline btn-sm"
                              style={{ display: 'flex', alignItems: 'center', gap: '5px', borderColor: '#6B7280', color: '#6B7280' }}
                            >
                              <XCircle size={14} /> Reject
                            </button>
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Clock size={13} /> {exp.verification_status === 'verified' ? 'Approved' : 'Rejected'}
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
