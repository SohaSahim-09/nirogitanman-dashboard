'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import { Star, Award, FileText, CalendarDays } from 'lucide-react'
import styles from './onboarding.module.css'

const AVAILABLE_DAYS_OPTIONS = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'
]

export default function ExpertOnboardingPage() {
  const supabase = createClient()
  const { toast } = useToast()
  const router = useRouter()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [user, setUser] = useState<any>(null)

  // Form states
  const [fullName, setFullName] = useState('')
  const [expertiseArea, setExpertiseArea] = useState('Yoga & Meditation')
  const [credentials, setCredentials] = useState('')
  const [specializations, setSpecializations] = useState('')
  const [yearsExperience, setYearsExperience] = useState(5)
  const [sessionFee, setSessionFee] = useState(500)
  const [bio, setBio] = useState('')
  const [selectedDays, setSelectedDays] = useState<string[]>([])

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        setUser(user)
        fetchExistingProfile(user.id)
      } else {
        router.push('/login')
      }
    })
  }, [])

  async function fetchExistingProfile(userId: string) {
    setLoading(true)
    try {
      const { data: pData } = await ((supabase as any).from('profiles') as any).select('*').eq('id', userId).single()
      if (pData) {
        setFullName(pData.full_name || '')
      }

      const { data: eData } = await ((supabase as any).from('expert_profiles') as any).select('*').eq('id', userId).single()
      if (eData) {
        setExpertiseArea(eData.expertise_area || '')
        setCredentials((eData.credentials || []).join(', '))
        setSpecializations((eData.specializations || []).join(', '))
        setYearsExperience(eData.years_experience || 5)
        setSessionFee(eData.session_fee || 500)
        setBio(eData.bio || '')
        setSelectedDays(eData.available_days || [])
      }
    } catch (e) {
      console.log('No existing expert profile found, ready to create.')
    } finally {
      setLoading(false)
    }
  }

  function handleDayToggle(day: string) {
    if (selectedDays.includes(day)) {
      setSelectedDays(selectedDays.filter(d => d !== day))
    } else {
      setSelectedDays([...selectedDays, day])
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!user) return
    setSaving(true)

    const credArray = credentials.split(',').map(c => c.trim()).filter(Boolean)
    const specArray = specializations.split(',').map(s => s.trim()).filter(Boolean)

    try {
      // Upsert profile in expert_profiles
      const { error } = await ((supabase as any).from('expert_profiles') as any).upsert({
        id: user.id,
        profile_id: user.id,
        full_name: fullName,
        expertise_area: expertiseArea,
        credentials: credArray,
        specializations: specArray,
        years_experience: yearsExperience,
        bio,
        session_fee: sessionFee,
        available_days: selectedDays,
        verification_status: 'pending', // Default back to pending upon changes
        updated_at: new Date().toISOString()
      } as any)

      if (error) throw error

      // Also update display name in profiles if changed
      await ((supabase as any).from('profiles') as any).update({
        full_name: fullName
      } as any).eq('id', user.id)

      toast('success', 'Profile Submitted', 'Your expert credentials have been saved. Status is now under review.')
      router.push('/expert')
      router.refresh()
    } catch (err: any) {
      toast('error', 'Submission Failed', err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
        <span className="spinner" />
      </div>
    )
  }

  return (
    <div className={styles.onboardContainer}>
      <div className="page-header">
        <h2 className="page-title">Wellness Expert Onboarding 🧘</h2>
        <p className="page-subtitle">Complete your wellness credentials to register as an expert advisor in yoga, nutrition or counseling.</p>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Professional Profile</span>
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit} className="authForm" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            
            <div className="input-group">
              <label className="input-label">Full Name</label>
              <input 
                type="text" 
                className="input" 
                placeholder="Priya Yogacharya" 
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                required
              />
            </div>

            <div className="grid-2">
              <div className="input-group">
                <label className="input-label">Area of Expertise</label>
                <select 
                  className="select"
                  value={expertiseArea}
                  onChange={e => setExpertiseArea(e.target.value)}
                >
                  <option value="Yoga & Meditation">Yoga & Meditation</option>
                  <option value="Ayurvedic Nutrition">Ayurvedic Nutrition</option>
                  <option value="Holistic Wellness">Holistic Wellness</option>
                  <option value="Naturopathy">Naturopathy</option>
                </select>
              </div>

              <div className="input-group">
                <label className="input-label">Credentials & Certifications (Comma-separated)</label>
                <input 
                  type="text" 
                  className="input" 
                  placeholder="RYT-500, Certified Nutritionist" 
                  value={credentials}
                  onChange={e => setCredentials(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid-2">
              <div className="input-group">
                <label className="input-label">Years of Experience</label>
                <input 
                  type="number" 
                  className="input" 
                  min="0"
                  value={yearsExperience}
                  onChange={e => setYearsExperience(parseInt(e.target.value) || 0)}
                  required
                />
              </div>

              <div className="input-group">
                <label className="input-label">Session Fee Per Hour (₹)</label>
                <input 
                  type="number" 
                  className="input" 
                  min="0"
                  value={sessionFee}
                  onChange={e => setSessionFee(parseInt(e.target.value) || 0)}
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label className="input-label">Specializations / Key Focus Areas (Comma-separated)</label>
              <input 
                type="text" 
                className="input" 
                placeholder="Therapeutic Yoga, Weight Management, Stress Management" 
                value={specializations}
                onChange={e => setSpecializations(e.target.value)}
                required
              />
            </div>

            <div className="input-group">
              <label className="input-label">Advisor Biography</label>
              <textarea 
                className="textarea" 
                placeholder="Describe your holistic advice approach, background, and session details."
                value={bio}
                onChange={e => setBio(e.target.value)}
                required
              />
            </div>

            <div className="input-group">
              <label className="input-label">Weekly Availability Days</label>
              <div className={styles.daysGrid}>
                {AVAILABLE_DAYS_OPTIONS.map(day => (
                  <label key={day} className={styles.dayCheckbox}>
                    <input 
                      type="checkbox" 
                      checked={selectedDays.includes(day)}
                      onChange={() => handleDayToggle(day)}
                    />
                    {day}
                  </label>
                ))}
              </div>
            </div>

            <div className={styles.formActions}>
              <button 
                type="submit" 
                className="btn btn-primary" 
                style={{ flex: 1 }}
                disabled={saving || selectedDays.length === 0}
              >
                {saving ? 'Saving Details...' : 'Submit Profile for Verification'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
