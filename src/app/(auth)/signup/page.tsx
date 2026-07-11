'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, Stethoscope, User, Star, AlertCircle, CheckCircle2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import AuthLeft from '../AuthLeft'
import type { UserRole } from '@/lib/supabase/types'
import styles from '../auth.module.css'

const ROLES: { id: UserRole; label: string; desc: string; icon: React.ReactNode }[] = [
  {
    id: 'patient',
    label: 'Patient',
    desc: 'Book consultations & manage wellness',
    icon: <User size={18} />,
  },
  {
    id: 'doctor',
    label: 'Doctor',
    desc: 'Manage appointments & patients',
    icon: <Stethoscope size={18} />,
  },
  {
    id: 'expert',
    label: 'Expert',
    desc: 'Yoga, nutrition & wellness coaching',
    icon: <Star size={18} />,
  },
]

export default function SignupPage() {
  const router = useRouter()
  const supabase = createClient()

  const [step, setStep] = useState<1 | 2>(1)
  const [role, setRole] = useState<UserRole>('patient')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPass, setConfirmPass] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const passwordStrength = (() => {
    if (password.length === 0) return 0
    let score = 0
    if (password.length >= 8) score++
    if (/[A-Z]/.test(password)) score++
    if (/[0-9]/.test(password)) score++
    if (/[^A-Za-z0-9]/.test(password)) score++
    return score
  })()

  const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong'][passwordStrength]
  const strengthColor = ['', '#C0392B', '#D9A54A', '#4A8B7F', '#2D4A34'][passwordStrength]

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (password !== confirmPass) {
      setError('Passwords do not match.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }

    setLoading(true)

    const { data, error: authError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          role,
        },
      },
    })

    if (authError) {
      setError(authError.message)
      setLoading(false)
      return
    }

    if (data.user) {
      setSuccess(true)
      // Small delay then redirect to their portal
      setTimeout(() => {
        router.push(`/${role}`)
        router.refresh()
      }, 1500)
    }
  }

  if (success) {
    return (
      <div className={styles.authRoot}>
        <AuthLeft />
        <div className={styles.authRight}>
          <div className={styles.authFormWrapper} style={{ textAlign: 'center' }}>
            <div style={{ marginBottom: 'var(--space-6)', display: 'flex', justifyContent: 'center' }}>
              <CheckCircle2 size={56} color="var(--color-success)" strokeWidth={1.5} />
            </div>
            <h2 className={styles.authFormTitle}>Account created!</h2>
            <p className={styles.authFormSubtitle}>
              Welcome to Nirogitanman, {fullName.split(' ')[0]}. Taking you to your dashboard…
            </p>
            <span className="spinner" style={{ width: 28, height: 28, margin: 'var(--space-6) auto', display: 'block' }} />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.authRoot}>
      {/* Left: Branding */}
      <AuthLeft />

      {/* Right: Sign-up Form */}
      <div className={styles.authRight}>
        <div className={styles.authFormWrapper}>
          {/* Step indicator */}
          <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-6)', alignItems: 'center' }}>
            <div style={{
              width: 24, height: 24, borderRadius: '50%',
              background: step >= 1 ? 'var(--color-primary)' : 'var(--color-border)',
              color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.75rem', fontWeight: 700, flexShrink: 0
            }}>1</div>
            <div style={{ flex: 1, height: 2, background: step >= 2 ? 'var(--color-primary)' : 'var(--color-border)', borderRadius: 1 }} />
            <div style={{
              width: 24, height: 24, borderRadius: '50%',
              background: step >= 2 ? 'var(--color-primary)' : 'var(--color-border)',
              color: step >= 2 ? '#fff' : 'var(--color-text-muted)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.75rem', fontWeight: 700, flexShrink: 0
            }}>2</div>
          </div>

          {step === 1 ? (
            <>
              <h2 className={styles.authFormTitle}>Create account</h2>
              <p className={styles.authFormSubtitle}>Start your holistic wellness journey</p>

              <div className={styles.authForm}>
                {/* Role selector */}
                <div className="input-group">
                  <label className="input-label">I am joining as</label>
                  <div className={styles.roleGrid}>
                    {ROLES.map(r => (
                      <button
                        key={r.id}
                        type="button"
                        id={`role-${r.id}`}
                        onClick={() => setRole(r.id)}
                        className={`${styles.roleCard} ${role === r.id ? styles.selected : ''}`}
                      >
                        <span className={styles.roleCardIcon}>{r.icon}</span>
                        <span className={styles.roleCardLabel}>{r.label}</span>
                        <span className={styles.roleCardDesc}>{r.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="input-group">
                  <label className="input-label" htmlFor="signup-name">Full name</label>
                  <input
                    id="signup-name"
                    type="text"
                    className="input"
                    placeholder="Dr. Ayesha Khan"
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    autoFocus
                  />
                </div>

                <button
                  id="signup-next"
                  type="button"
                  className="btn btn-primary btn-lg"
                  style={{ width: '100%' }}
                  onClick={() => setStep(2)}
                  disabled={!fullName.trim()}
                >
                  Continue
                </button>
              </div>
            </>
          ) : (
            <>
              <h2 className={styles.authFormTitle}>Set your credentials</h2>
              <p className={styles.authFormSubtitle}>
                Almost there, {fullName.split(' ')[0]}!
              </p>

              {error && (
                <div className={styles.authError} role="alert" style={{ marginBottom: 'var(--space-4)' }}>
                  <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>{error}</span>
                </div>
              )}

              <form className={styles.authForm} onSubmit={handleSignup} noValidate>
                <div className="input-group">
                  <label className="input-label" htmlFor="signup-email">Email address</label>
                  <input
                    id="signup-email"
                    type="email"
                    className="input"
                    placeholder="you@example.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                    autoFocus
                  />
                </div>

                <div className="input-group">
                  <label className="input-label" htmlFor="signup-password">Password</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      id="signup-password"
                      type={showPass ? 'text' : 'password'}
                      className="input"
                      placeholder="Min. 8 characters"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      required
                      style={{ paddingRight: '44px' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(v => !v)}
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                      style={{
                        position: 'absolute', right: '12px', top: '50%',
                        transform: 'translateY(-50%)', background: 'none',
                        border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)',
                        padding: '4px', display: 'flex', alignItems: 'center'
                      }}
                    >
                      {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {password.length > 0 && (
                    <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center', marginTop: 'var(--space-1)' }}>
                      {[1,2,3,4].map(n => (
                        <div key={n} style={{
                          flex: 1, height: 3, borderRadius: 2,
                          background: passwordStrength >= n ? strengthColor : 'var(--color-border)',
                          transition: 'background 0.2s'
                        }} />
                      ))}
                      <span style={{ fontSize: '0.75rem', color: strengthColor, fontWeight: 500, minWidth: 36 }}>
                        {strengthLabel}
                      </span>
                    </div>
                  )}
                </div>

                <div className="input-group">
                  <label className="input-label" htmlFor="signup-confirm">Confirm password</label>
                  <input
                    id="signup-confirm"
                    type={showPass ? 'text' : 'password'}
                    className="input"
                    placeholder="Repeat your password"
                    value={confirmPass}
                    onChange={e => setConfirmPass(e.target.value)}
                    required
                    style={{
                      borderColor: confirmPass.length > 0 && confirmPass !== password
                        ? '#C0392B' : undefined
                    }}
                  />
                </div>

                <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ flex: 1 }}
                    onClick={() => { setStep(1); setError('') }}
                  >
                    Back
                  </button>
                  <button
                    id="signup-submit"
                    type="submit"
                    className="btn btn-primary"
                    style={{ flex: 2 }}
                    disabled={loading || !email || !password || !confirmPass}
                  >
                    {loading ? (
                      <><span className="spinner" style={{ width: 16, height: 16 }} /> Creating…</>
                    ) : (
                      'Create account'
                    )}
                  </button>
                </div>
              </form>
            </>
          )}

          <p className={styles.authFooter}>
            Already have an account?{' '}
            <Link href="/login">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
