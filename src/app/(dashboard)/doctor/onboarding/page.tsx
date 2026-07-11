'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import { Stethoscope, Award, FileText, CalendarDays } from 'lucide-react'
import styles from './onboarding.module.css'

const AVAILABLE_DAYS_OPTIONS = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'
]

export default function DoctorOnboardingPage() {
  const supabase = createClient()
  const { toast } = useToast()
  const router = useRouter()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [user, setUser] = useState<any>(null)

  // Form states
  const [fullName, setFullName] = useState('')
  const [specialty, setSpecialty] = useState('Ayurvedic Medicine')
  const [qualifications, setQualifications] = useState('')
  const [licenseNumber, setLicenseNumber] = useState('')
  const [yearsExperience, setYearsExperience] = useState(5)
  const [consultationFee, setConsultationFee] = useState(500)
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

      const { data: dData } = await ((supabase as any).from('doctor_profiles') as any).select('*').eq('id', userId).single()
      if (dData) {
        setSpecialty(dData.specialty || '')
        setQualifications((dData.qualifications || []).join(', '))
        setLicenseNumber(dData.license_number || '')
        setYearsExperience(dData.years_experience || 5)
        setConsultationFee(dData.consultation_fee || 500)
        setBio(dData.bio || '')
        setSelectedDays(dData.available_days || [])
      }
    } catch (e) {
      console.log('No existing doctor profile found, ready to create.')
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

    const qualArray = qualifications.split(',').map(q => q.trim()).filter(Boolean)

    try {
      // Upsert profile in doctor_profiles
      const { error } = await ((supabase as any).from('doctor_profiles') as any).upsert({
        id: user.id,
        profile_id: user.id,
        full_name: fullName,
        specialty,
        qualifications: qualArray,
        license_number: licenseNumber,
        years_experience: yearsExperience,
        bio,
        consultation_fee: consultationFee,
        available_days: selectedDays,
        verification_status: 'pending', // Default back to pending upon changes
        updated_at: new Date().toISOString()
      } as any)

      if (error) throw error

      // Also update display name in profiles if changed
      await ((supabase as any).from('profiles') as any).update({
        full_name: fullName
      } as any).eq('id', user.id)

      toast('success', 'Profile Submitted', 'Your doctor credentials have been saved. Status is now under review.')
      router.push('/doctor')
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
        <h2 className="page-title">Doctor Credentials Onboarding 🩺</h2>
        <p className="page-subtitle">Complete your professional registration to appear in the patient consultation registry.</p>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Professional Details</span>
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit} className="authForm" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            
            <div className="input-group">
              <label className="input-label">Full Professional Name (with prefix)</label>
              <input 
                type="text" 
                className="input" 
                placeholder="Dr. Rajesh Mehta" 
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                required
              />
            </div>

            <div className="grid-2">
              <div className="input-group">
                <label className="input-label">Specialization</label>
                <select 
                  className="select"
                  value={specialty}
                  onChange={e => setSpecialty(e.target.value)}
                >
                  <option value="Ayurvedic Medicine">Ayurvedic Medicine</option>
                  <option value="Allopathic Medicine">Allopathic Medicine</option>
                  <option value="General Medicine">General Medicine</option>
                  <option value="Yoga & Naturopathy">Yoga & Naturopathy</option>
                  <option value="Holistic Nutrition">Holistic Nutrition</option>
                </select>
              </div>

              <div className="input-group">
                <label className="input-label">License Registration Number</label>
                <input 
                  type="text" 
                  className="input" 
                  placeholder="MCI-184729" 
                  value={licenseNumber}
                  onChange={e => setLicenseNumber(e.target.value)}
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
                <label className="input-label">Consultation Fee (₹)</label>
                <input 
                  type="number" 
                  className="input" 
                  min="0"
                  value={consultationFee}
                  onChange={e => setConsultationFee(parseInt(e.target.value) || 0)}
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label className="input-label">Qualifications (Comma-separated)</label>
              <input 
                type="text" 
                className="input" 
                placeholder="BAMS, MD (Ayurveda), YIC" 
                value={qualifications}
                onChange={e => setQualifications(e.target.value)}
                required
              />
            </div>

            <div className="input-group">
              <label className="input-label">Professional Biography</label>
              <textarea 
                className="textarea" 
                placeholder="Write a brief intro about your medical focus, background, and therapies offered."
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
                {saving ? 'Submitting Details...' : 'Submit Profile for Verification'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
