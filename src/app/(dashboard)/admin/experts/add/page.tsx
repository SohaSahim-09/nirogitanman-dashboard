'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { createClient as getAdminClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import { Star, User, Shield, Info, CheckCircle2, AlertTriangle, Key } from 'lucide-react'

export default function AddExpertPage() {
  const { toast } = useToast()
  const adminClient = getAdminClient()

  // Form states
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [expertiseArea, setExpertiseArea] = useState('Yoga & Meditation')
  const [credentials, setCredentials] = useState('')
  const [yearsExperience, setYearsExperience] = useState<number>(5)
  const [sessionFee, setSessionFee] = useState<number>(400)
  const [bio, setBio] = useState('')
  const [isVerified, setIsVerified] = useState(true)

  // Flow states
  const [loading, setLoading] = useState(false)
  const [createdExpert, setCreatedExpert] = useState<{ name: string; email: string; pass: string; id: string } | null>(null)

  function generateRandomPassword() {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%"
    let pass = "Exp@"
    for (let i = 0; i < 8; i++) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    setPassword(pass)
  }

  async function handleAddExpert(e: React.FormEvent) {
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
            role: 'expert',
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

      // 4. Insert expert details into expert_profiles table
      const credsArray = credentials.split(',').map(c => c.trim()).filter(Boolean)
      const status = isVerified ? 'verified' : 'pending'

      const { error: dbErr } = await ((adminClient as any).from as any)('expert_profiles').insert({
        id: newUserId,
        profile_id: newUserId,
        full_name: fullName.trim(),
        expertise_area: expertiseArea,
        credentials: credsArray,
        years_experience: Number(yearsExperience),
        bio: bio.trim(),
        session_fee: Number(sessionFee),
        available_days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        verification_status: status,
      })

      if (dbErr) throw dbErr

      setCreatedExpert({
        name: fullName.trim(),
        email: email.trim(),
        pass: password,
        id: newUserId
      })

      toast('success', 'Expert Account Created', 'Expert registered and profile verified.')
      
      // Reset form
      setFullName('')
      setEmail('')
      setPassword('')
      setCredentials('')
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
        <h2 className="page-title">Add New Expert ⭐</h2>
        <p className="page-subtitle">Manually register a wellness expert profile directly into the system database.</p>
      </div>

      {createdExpert && (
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
            <strong style={{ fontSize: '1.0625rem' }}>Expert Registered Successfully!</strong>
          </div>
          <p style={{ fontSize: '0.875rem', color: 'var(--color-text)', margin: 0 }}>
            The account is active and verified. Please share these credentials with the expert:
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
            <div><strong>Email:</strong> {createdExpert.email}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <strong>Password:</strong> {createdExpert.pass}
              <span className="badge badge-warning" style={{ fontSize: '0.6875rem', display: 'flex', alignItems: 'center', gap: '3px' }}>
                <Key size={10} /> Temp password
              </span>
            </div>
            <div><strong>Profile Link:</strong> <Link href={`/admin/experts/details?id=${createdExpert.id}`} style={{ textDecoration: 'underline', color: 'var(--color-primary)' }}>View Details page</Link></div>
          </div>
          <button className="btn btn-primary btn-sm" style={{ width: 'fit-content', marginTop: '4px' }} onClick={() => setCreatedExpert(null)}>
            Add Another Expert
          </button>
        </div>
      )}

      <div className="grid-3" style={{ alignItems: 'flex-start' }}>
        {/* Main form card */}
        <div className="card" style={{ gridColumn: 'span 2' }}>
          <div className="card-header">
            <span className="card-title">Expert Credentials & Details</span>
          </div>
          <div className="card-body">
            <form onSubmit={handleAddExpert}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div className="input-group">
                  <label className="input-label">Full Name</label>
                  <input
                    type="text"
                    required
                    className="input"
                    placeholder="e.g. Sita Wellness Coach"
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
                    placeholder="e.g. sita@test.com"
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
                  <label className="input-label">Expertise Area</label>
                  <select className="select" value={expertiseArea} onChange={e => setExpertiseArea(e.target.value)}>
                    <option value="Yoga & Meditation">Yoga & Meditation</option>
                    <option value="Ayurvedic Nutrition">Ayurvedic Nutrition</option>
                    <option value="Holistic Wellness">Holistic Wellness</option>
                    <option value="Ayurvedic Lifestyle Counseling">Ayurvedic Lifestyle Counseling</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div className="input-group" style={{ gridColumn: 'span 2' }}>
                  <label className="input-label">Credentials / Certifications (comma separated)</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="e.g. Certified Yoga Instructor, B.Sc. Nutrition"
                    value={credentials}
                    onChange={e => setCredentials(e.target.value)}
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
                  <label className="input-label">Session Fee (₹/hr)</label>
                  <input
                    type="number"
                    min={0}
                    className="input"
                    value={sessionFee}
                    onChange={e => setSessionFee(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="input-group" style={{ marginBottom: '20px' }}>
                <label className="input-label">Professional Biography</label>
                <textarea
                  className="textarea"
                  rows={4}
                  placeholder="Describe expert focus, methods, and wellness history..."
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

              <button disabled={loading} type="submit" className="btn btn-accent" style={{ width: '100%' }}>
                {loading ? 'Registering Expert...' : 'Register and Verify Expert'}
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
              <span><strong>Auto-Verification:</strong> Enabling the verification checkbox bypasses the public vetting flow. The expert profile goes live instantly.</span>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <Info size={16} style={{ flexShrink: 0, color: 'var(--color-primary)' }} />
              <span><strong>Credentials:</strong> Separate multiple credentials with commas to generate formatted tags in search listings.</span>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <AlertTriangle size={16} style={{ flexShrink: 0, color: '#D9A54A' }} />
              <span><strong>Credentials Check:</strong> Please ensure the credentials are valid before onboarding manually to prevent legal audit gaps.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
