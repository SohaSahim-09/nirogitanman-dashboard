'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import { User, ShieldAlert, Award, Calendar, FileText, Check, Settings, Trash2 } from 'lucide-react'
import styles from './profile.module.css'

export default function ProfilePage() {
  const supabase = createClient()
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [profile, setProfile] = useState<any>(null)
  const [user, setUser] = useState<any>(null)

  // Tabs
  const [activeTab, setActiveTab] = useState<'overview' | 'health' | 'appointments' | 'diet_history' | 'settings'>('overview')

  // Overview edit mode
  const [editing, setEditing] = useState(false)
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [dob, setDob] = useState('')
  const [bloodGroup, setBloodGroup] = useState('Unknown')
  const [height, setHeight] = useState(175)
  const [weight, setWeight] = useState(70)

  // Sub-data
  const [bookings, setBookings] = useState<any[]>([])
  const [dietHistory, setDietHistory] = useState<any[]>([])
  const [ordersCount, setOrdersCount] = useState(0)

  // Allergies state
  const [allergies, setAllergies] = useState<string[]>([])
  const [newAllergy, setNewAllergy] = useState('')

  // Settings state (saved in localstorage)
  const [emailNotif, setEmailNotif] = useState(true)
  const [appReminder, setAppReminder] = useState(true)
  const [dietReminder, setDietReminder] = useState(true)

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        setUser(user)
        fetchProfileData(user.id)
      }
    })

    // Load notification toggles
    const savedEmail = localStorage.getItem('niro_notif_email')
    const savedApp = localStorage.getItem('niro_notif_app')
    const savedDiet = localStorage.getItem('niro_notif_diet')

    if (savedEmail !== null) setEmailNotif(savedEmail === 'true')
    if (savedApp !== null) setAppReminder(savedApp === 'true')
    if (savedDiet !== null) setDietReminder(savedDiet === 'true')
  }, [])

  async function fetchProfileData(userId: string) {
    setLoading(true)
    try {
      // 1. Fetch profiles table
      const { data: pData } = await ((supabase as any).from('profiles') as any).select('*').eq('id', userId).single()
      setProfile(pData)
      if (pData) {
        setFullName(pData.full_name || '')
      }

      // 2. Fetch bookings
      const { data: bData } = await ((supabase as any).from as any)('bookings')
        .select('*')
        .eq('patient_id', userId)
        .order('appointment_date', { ascending: false })
      setBookings(bData || [])

      // 3. Fetch diet assessments
      const { data: dData } = await ((supabase as any).from as any)('diet_assessments')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
      setDietHistory(dData || [])

      // Find latest assessment parameters
      if (dData && dData.length > 0) {
        const latest = (dData as any[])[0]
        setHeight((latest as any).height_cm || 175)
        setWeight((latest as any).weight_kg || 70)
        setAllergies((latest as any).allergies || [])
        setDob((latest as any).gender || '') // Use as placeholder or standard
      }

      // 4. Fetch orders count
      const { count } = await ((supabase as any).from as any)('orders')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
      setOrdersCount(count || 0)

    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  async function handleSaveChanges() {
    if (!user) return
    setSaving(true)
    try {
      const { error } = await ((supabase as any).from('profiles') as any).update({
        full_name: fullName,
        updated_at: new Date().toISOString()
      }).eq('id', user.id)

      if (error) throw error

      toast('success', 'Profile Updated', 'Your profile details have been saved.')
      setEditing(false)
      fetchProfileData(user.id)
    } catch (e: any) {
      toast('error', 'Update Failed', e.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleAddAllergy() {
    if (!newAllergy.trim()) return
    const updated = [...allergies, newAllergy.trim()]
    setAllergies(updated)
    setNewAllergy('')

    // Update in latest diet assessment if available
    if (user && dietHistory.length > 0) {
      await ((supabase as any).from as any)('diet_assessments')
        .update({ allergies: updated } as any)
        .eq('id', dietHistory[0].id)
      toast('success', 'Allergy Added', 'Allergies list updated.')
    }
  }

  async function handleRemoveAllergy(item: string) {
    const updated = allergies.filter(a => a !== item)
    setAllergies(updated)

    if (user && dietHistory.length > 0) {
      await ((supabase as any).from as any)('diet_assessments')
        .update({ allergies: updated })
        .eq('id', dietHistory[0].id)
      toast('info', 'Allergy Removed', 'Allergies list updated.')
    }
  }

  function handleSaveNotif(key: string, value: boolean) {
    localStorage.setItem(key, value.toString())
    toast('success', 'Settings Saved', 'Notification preferences updated.')
  }

  const initials = profile?.full_name?.split(' ').map((n: string) => n[0]).join('').substring(0, 2) || 'AS'

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
        <span className="spinner" />
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Profile and Settings</h2>
        <p className="page-subtitle">Manage your personal information, health metrics, records and notifications.</p>
      </div>

      {/* Header Card */}
      <div className={styles.profileHeader}>
        <div className={styles.avatarCircle}>{initials}</div>
        <div className={styles.headerMeta}>
          <h3 className={styles.profileName}>{profile?.full_name || 'Wellness User'}</h3>
          <span className={styles.profileRole}>Patient Account</span>
          <div className={styles.memberSince}>
            Email: {profile?.email} | Member since: {new Date(profile?.created_at).toLocaleDateString()}
          </div>
        </div>
        <button className="btn btn-outline" onClick={() => setEditing(prev => !prev)}>
          {editing ? 'Cancel' : 'Edit Profile'}
        </button>
      </div>

      {/* Tab Navigation */}
      <div className={styles.tabNav}>
        <button className={`${styles.tabBtn} ${activeTab === 'overview' ? styles.active : ''}`} onClick={() => setActiveTab('overview')}>Overview</button>
        <button className={`${styles.tabBtn} ${activeTab === 'health' ? styles.active : ''}`} onClick={() => setActiveTab('health')}>Health Records</button>
        <button className={`${styles.tabBtn} ${activeTab === 'appointments' ? styles.active : ''}`} onClick={() => setActiveTab('appointments')}>Appointments ({bookings.length})</button>
        <button className={`${styles.tabBtn} ${activeTab === 'diet_history' ? styles.active : ''}`} onClick={() => setActiveTab('diet_history')}>Diet Plan History</button>
        <button className={`${styles.tabBtn} ${activeTab === 'settings' ? styles.active : ''}`} onClick={() => setActiveTab('settings')}>Settings</button>
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="card">
          <div className="card-header"><span className="card-title">Personal Information</span></div>
          <div className="card-body">
            <div className={styles.statsRow}>
              <div className={styles.statItem}><div className={styles.statVal}>{bookings.length}</div><div className={styles.statLbl}>Consultations</div></div>
              <div className={styles.statItem}><div className={styles.statVal}>{dietHistory.length}</div><div className={styles.statLbl}>Diet Plans</div></div>
              <div className={styles.statItem}><div className={styles.statVal}>{ordersCount}</div><div className={styles.statLbl}>Orders</div></div>
              <div className={styles.statItem}><div className={styles.statVal}>{allergies.length}</div><div className={styles.statLbl}>Allergies</div></div>
            </div>

            <div className="grid-2">
              <div className="input-group">
                <label className="input-label">Full Name</label>
                {editing ? (
                  <input type="text" className="input" value={fullName} onChange={e => setFullName(e.target.value)} />
                ) : (
                  <div style={{ padding: '10px 0', fontWeight: 600 }}>{profile?.full_name}</div>
                )}
              </div>
              <div className="input-group">
                <label className="input-label">Email Address</label>
                <div style={{ padding: '10px 0', color: 'var(--color-text-muted)' }}>{profile?.email}</div>
              </div>
              <div className="input-group">
                <label className="input-label">Height (cm)</label>
                <div style={{ padding: '10px 0', fontWeight: 600 }}>{height} cm</div>
              </div>
              <div className="input-group">
                <label className="input-label">Weight (kg)</label>
                <div style={{ padding: '10px 0', fontWeight: 600 }}>{weight} kg</div>
              </div>
            </div>

            {editing && (
              <button className="btn btn-primary" style={{ marginTop: '20px' }} onClick={handleSaveChanges} disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* HEALTH RECORDS TAB */}
      {activeTab === 'health' && (
        <div className="card">
          <div className="card-header"><span className="card-title">Allergies and Dietary Sensitivities</span></div>
          <div className="card-body">
            <div className="input-group" style={{ maxWidth: '480px', marginBottom: '20px' }}>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g. Soy, Peanuts, Dairy"
                  value={newAllergy}
                  onChange={e => setNewAllergy(e.target.value)}
                />
                <button className="btn btn-primary" onClick={handleAddAllergy}>Add Allergy</button>
              </div>
            </div>

            {allergies.length === 0 ? (
              <p style={{ fontSize: '0.875rem', color: 'var(--color-text-light)' }}>No recorded food allergies.</p>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {allergies.map((allergy, i) => (
                  <span key={i} style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 14px',
                    background: 'var(--color-accent-light)',
                    color: 'var(--color-accent-dark)',
                    border: '1.5px solid #EDCFA0',
                    borderRadius: 'var(--radius-full)',
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                  }}>
                    {allergy}
                    <button onClick={() => handleRemoveAllergy(allergy)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-accent-dark)', fontSize: '0.875rem' }}>&times;</button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* APPOINTMENTS HISTORY */}
      {activeTab === 'appointments' && (
        <div className="card">
          <div className="card-header"><span className="card-title">My Appointments</span></div>
          <div className="card-body">
            {bookings.length === 0 ? (
              <p style={{ fontSize: '0.875rem', color: 'var(--color-text-light)' }}>No appointments booked yet.</p>
            ) : (
              <div className="table-wrapper">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Time Slot</th>
                      <th>Type</th>
                      <th>Fee</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.map(b => (
                      <tr key={b.id}>
                        <td>{new Date(b.appointment_date).toLocaleDateString()}</td>
                        <td>{b.appointment_time}</td>
                        <td style={{ textTransform: 'capitalize' }}>{b.booking_type}</td>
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
      )}

      {/* DIET HISTORY */}
      {activeTab === 'diet_history' && (
        <div className="card">
          <div className="card-header"><span className="card-title">Saved Diet Assessments</span></div>
          <div className="card-body">
            {dietHistory.length === 0 ? (
              <p style={{ fontSize: '0.875rem', color: 'var(--color-text-light)' }}>No diet plan history found.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {dietHistory.map(dh => (
                  <div key={dh.id} style={{
                    padding: '12px 16px',
                    border: '1px solid var(--color-border-light)',
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>Goal: {dh.goal.replace('_', ' ').toUpperCase()}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-light)', marginTop: '2px' }}>
                        Generated on: {new Date(dh.created_at).toLocaleDateString()} | Target: {dh.generated_plan?.calories || 2000} kcal
                      </div>
                    </div>
                    <span className="badge badge-primary">Saved</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SETTINGS TAB */}
      {activeTab === 'settings' && (
        <div className="card">
          <div className="card-header"><span className="card-title">Notification Preferences</span></div>
          <div className="card-body">
            <div className={styles.toggleRow}>
              <span className={styles.toggleLabel}>Email notifications</span>
              <label className={styles.toggleSwitch}>
                <input
                  type="checkbox"
                  checked={emailNotif}
                  onChange={e => {
                    setEmailNotif(e.target.checked)
                    handleSaveNotif('niro_notif_email', e.target.checked)
                  }}
                />
                <span className={styles.slider} />
              </label>
            </div>

            <div className={styles.toggleRow}>
              <span className={styles.toggleLabel}>Appointment reminders</span>
              <label className={styles.toggleSwitch}>
                <input
                  type="checkbox"
                  checked={appReminder}
                  onChange={e => {
                    setAppReminder(e.target.checked)
                    handleSaveNotif('niro_notif_app', e.target.checked)
                  }}
                />
                <span className={styles.slider} />
              </label>
            </div>

            <div className={styles.toggleRow}>
              <span className={styles.toggleLabel}>Weekly wellness tips & recommendations</span>
              <label className={styles.toggleSwitch}>
                <input
                  type="checkbox"
                  checked={dietReminder}
                  onChange={e => {
                    setDietReminder(e.target.checked)
                    handleSaveNotif('niro_notif_diet', e.target.checked)
                  }}
                />
                <span className={styles.slider} />
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
