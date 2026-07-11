'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { createClient as getAdminClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import { Stethoscope, User, Shield, Info, CheckCircle2, AlertTriangle, Key } from 'lucide-react'

// Unsplash doctor photos to assign deterministically if none uploaded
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

export default function AddDoctorPage() {
  const { toast } = useToast()
  const adminClient = getAdminClient()

  // Form states
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [specialty, setSpecialty] = useState('Ayurvedic Medicine')
  const [qualifications, setQualifications] = useState('')
  const [licenseNumber, setLicenseNumber] = useState('')
  const [yearsExperience, setYearsExperience] = useState<number>(5)
  const [consultationFee, setConsultationFee] = useState<number>(500)
  const [bio, setBio] = useState('')
  const [isVerified, setIsVerified] = useState(true)

  // Flow states
  const [loading, setLoading] = useState(false)
  const [createdDoctor, setCreatedDoctor] = useState<{ name: string; email: string; pass: string; id: string } | null>(null)

  function generateRandomPassword() {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%"
    let pass = "Doc@"
    for (let i = 0; i < 8; i++) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    setPassword(pass)
  }

  async function handleAddDoctor(e: React.FormEvent) {
    e.preventDefault()
    if (!fullName.trim() || !email.trim() || !password.trim()) {
      toast('error', 'Missing Fields', 'Name, email, and password are required.')
      return
    }

    setLoading(true)
    try {
      // 1. Create a clean isolated client (persistSession: false) so it doesn't log the admin out
      const cleanClient = createSupabaseClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        { auth: { persistSession: false } }
      )

      // 2. Sign up the new user
      const { data: authData, error: authError } = await cleanClient.auth.signUp({
        email: email.trim(),
        password: password.trim(),
        options: {
          data: {
            full_name: fullName.trim(),
            role: 'doctor',
          }
        }
      })

      if (authError || !authData.user) {
        throw new Error(authError?.message || 'Failed to create user auth record.')
      }

      const newUserId = authData.user.id

      // Wait 1.5 seconds for trigger to insert profiles row
      await new Promise(resolve => setTimeout(resolve, 1500))

      // 3. Confirm email using our secure RPC (authenticated as admin)
      const { error: rpcErr } = await (adminClient as any).rpc('admin_confirm_email', {
        target_email: email.trim()
      })
      if (rpcErr) {
        console.warn("RPC Confirm email error:", rpcErr)
      }

      // 4. Insert doctor details into doctor_profiles table
      const qualsArray = qualifications.split(',').map(q => q.trim()).filter(Boolean)
      const status = isVerified ? 'verified' : 'pending'

      const { error: dbErr } = await ((adminClient as any).from as any)('doctor_profiles').insert({
        id: newUserId,
        profile_id: newUserId,
        full_name: fullName.trim(),
        specialty,
        qualifications: qualsArray,
        license_number: licenseNumber.trim(),
        years_experience: Number(yearsExperience),
        bio: bio.trim(),
        consultation_fee: Number(consultationFee),
        available_days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        verification_status: status,
      })

      if (dbErr) throw dbErr

      setCreatedDoctor({
        name: fullName.trim(),
        email: email.trim(),
        pass: password,
        id: newUserId
      })

      toast('success', 'Doctor Account Created', 'Doctor registered and profile verified.')
      
      // Reset form
      setFullName('')
      setEmail('')
      setPassword('')
      setQualifications('')
      setLicenseNumber('')
      setBio('')
    } catch (err: any) {
      toast('error', 'Registration Failed', err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Add New Doctor 🩺</h2>
        <p className="page-subtitle">Manually register a doctor profile directly into the system database.</p>
      </div>

      {createdDoctor && (
        <div style={{
          background: 'var(--color-success-light)',
          border: '1.5px solid var(--color-success)',
          borderRadius: 'var(--radius-lg)',
          padding: '20px',
          marginBottom: '28px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-success)' }}>
            <CheckCircle2 size={22} />
            <strong style={{ fontSize: '1.0625rem' }}>Doctor Registered Successfully!</strong>
          </div>
          <p style={{ fontSize: '0.875rem', color: 'var(--color-text)', margin: 0 }}>
            The account is active and verified. Please share these credentials with the doctor:
          </p>
          <div style={{
            background: '#fff',
            border: '1.1px solid var(--color-border-light)',
            padding: '12px 16px',
            borderRadius: 'var(--radius-md)',
            fontFamily: 'monospace',
            fontSize: '0.9375rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
          }}>
            <div><strong>Email:</strong> {createdDoctor.email}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <strong>Password:</strong> {createdDoctor.pass}
              <span className="badge badge-warning" style={{ fontSize: '0.6875rem', display: 'flex', alignItems: 'center', gap: '3px' }}>
                <Key size={10} /> Temp password
              </span>
            </div>
            <div><strong>Profile Link:</strong> <Link href={`/admin/doctors/details?id=${createdDoctor.id}`} style={{ textDecoration: 'underline', color: 'var(--color-primary)' }}>View Details page</Link></div>
          </div>
          <button className="btn btn-primary btn-sm" style={{ width: 'fit-content', marginTop: '4px' }} onClick={() => setCreatedDoctor(null)}>
            Add Another Doctor
          </button>
        </div>
      )}

      <div className="grid-3" style={{ alignItems: 'flex-start' }}>
        {/* Main form card */}
        <div className="card" style={{ gridColumn: 'span 2' }}>
          <div className="card-header">
            <span className="card-title">Doctor Credentials & Details</span>
          </div>
          <div className="card-body">
            <form onSubmit={handleAddDoctor}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div className="input-group">
                  <label className="input-label">Full Name</label>
                  <input
                    type="text"
                    required
                    className="input"
                    placeholder="e.g. Dr. Arvind Swamy"
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                  />
                </div>
                <div className="input-group">
                  <label className="input-label">Email Address</label>
                  <input
                    type="email"
                    required
                    className="input"
                    placeholder="e.g. arvind@test.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div className="input-group">
                  <label className="input-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                    Password
                    <button type="button" onClick={generateRandomPassword} style={{ fontSize: '0.75rem', color: 'var(--color-primary)', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', padding: 0 }}>
                      Generate
                    </button>
                  </label>
                  <input
                    type="text"
                    required
                    className="input"
                    placeholder="Set temporary password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                  />
                </div>
                <div className="input-group">
                  <label className="input-label">Specialty</label>
                  <select className="select" value={specialty} onChange={e => setSpecialty(e.target.value)}>
                    <option value="Ayurvedic Medicine">Ayurvedic Medicine</option>
                    <option value="General Medicine">General Medicine</option>
                    <option value="Dermatology">Dermatology</option>
                    <option value="Nutrition">Nutrition</option>
                    <option value="Cardiology">Cardiology</option>
                    <option value="Yoga Therapy">Yoga Therapy</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div className="input-group">
                  <label className="input-label">Qualifications (comma separated)</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="e.g. BAMS, MD (Ayurveda)"
                    value={qualifications}
                    onChange={e => setQualifications(e.target.value)}
                  />
                </div>
                <div className="input-group">
                  <label className="input-label">License Number</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="e.g. LIC-DOC-1928"
                    value={licenseNumber}
                    onChange={e => setLicenseNumber(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                <div className="input-group">
                  <label className="input-label">Experience (Years)</label>
                  <input
                    type="number"
                    min={0}
                    className="input"
                    value={yearsExperience}
                    onChange={e => setYearsExperience(Number(e.target.value))}
                  />
                </div>
                <div className="input-group">
                  <label className="input-label">Consultation Fee (₹)</label>
                  <input
                    type="number"
                    min={0}
                    className="input"
                    value={consultationFee}
                    onChange={e => setConsultationFee(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="input-group" style={{ marginBottom: '20px' }}>
                <label className="input-label">Professional Biography</label>
                <textarea
                  className="textarea"
                  rows={4}
                  placeholder="Describe doctor expertise, focus, and history..."
                  value={bio}
                  onChange={e => setBio(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '24px' }}>
                <input
                  type="checkbox"
                  id="verify-checkbox"
                  checked={isVerified}
                  onChange={e => setIsVerified(e.target.checked)}
                  style={{ width: '16px', height: '16px', accentColor: 'var(--color-primary)' }}
                />
                <label htmlFor="verify-checkbox" style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text)' }}>
                  Mark account as Verified immediately
                </label>
              </div>

              <button disabled={loading} type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                {loading ? 'Registering Doctor...' : 'Register and Verify Doctor'}
              </button>
            </form>
          </div>
        </div>

        {/* Sidebar helper card */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Registration Guidelines</span>
          </div>
          <div className="card-body" style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)', lineHeight: 1.5, display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              <Shield size={16} style={{ flexShrink: 0, color: 'var(--color-primary)' }} />
              <span><strong>Auto-Verification:</strong> Enabling the verification checkbox bypasses the public vetting flow. The doctor profile goes live instantly.</span>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <Info size={16} style={{ flexShrink: 0, color: 'var(--color-primary)' }} />
              <span><strong>Qualifications:</strong> Separate multiple qualifications with commas to generate formatted tags in search listings.</span>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <AlertTriangle size={16} style={{ flexShrink: 0, color: '#D9A54A' }} />
              <span><strong>Credentials Check:</strong> Please ensure the license number is valid before onboarding manually to prevent legal audit gaps.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
