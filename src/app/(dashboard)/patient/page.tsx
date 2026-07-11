'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import {
  Calendar, Salad, MessageCircle, ShoppingBag, ArrowRight,
  User, Check, Info, Droplet, Plus, Trash2, Heart, Award
} from 'lucide-react'
import Link from 'next/link'
import { DashboardHeroBanner } from '@/components/layout/DashboardHeroBanner'
import styles from './patient.module.css'

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export default function PatientDashboardPage() {
  const supabase = createClient()
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState<any>(null)
  const [latestAssessment, setLatestAssessment] = useState<any>(null)
  const [upcomingBookings, setUpcomingBookings] = useState<any[]>([])
  const [activeOrders, setActiveOrders] = useState<any[]>([])

  // Local Water Tracker state
  const [waterGlasses, setWaterGlasses] = useState<number>(0)
  const todayStr = new Date().toISOString().split('T')[0]

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        fetchDashboardData(user.id)
      }
    })

    // Init Water Tracker from localStorage
    const savedWater = localStorage.getItem(`niro_water_${todayStr}`)
    if (savedWater) {
      setWaterGlasses(parseInt(savedWater) || 0)
    }
  }, [])

  async function fetchDashboardData(userId: string) {
    setLoading(true)
    try {
      // 1. Fetch Profile
      const { data: pData } = await ((supabase as any).from('profiles') as any).select('*').eq('id', userId).single()
      setProfile(pData)

      // 2. Fetch Latest Diet Assessment
      const { data: dData } = await ((supabase as any).from as any)('diet_assessments')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)

      if (dData && dData.length > 0) {
        setLatestAssessment(dData[0])
      }

      // 3. Fetch Upcoming Bookings
      const { data: bData } = await ((supabase as any).from as any)('bookings')
        .select('*')
        .eq('patient_id', userId)
        .gte('appointment_date', todayStr)
        .neq('status', 'cancelled')
        .order('appointment_date', { ascending: true })
        .order('appointment_time', { ascending: true })
        .limit(3)

      setUpcomingBookings(bData || [])

      // 4. Fetch Active Orders
      const { data: oData } = await ((supabase as any).from as any)('orders')
        .select('*')
        .eq('user_id', userId)
        .in('status', ['placed', 'processing', 'shipped'])
        .order('created_at', { ascending: false })

      setActiveOrders(oData || [])

    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  function handleWaterClick(glassIdx: number) {
    let newGlasses = waterGlasses
    if (glassIdx === waterGlasses - 1) {
      // Clicked the last filled glass -> remove it
      newGlasses = waterGlasses - 1
    } else {
      // Fill up to this glass
      newGlasses = glassIdx + 1
    }
    setWaterGlasses(newGlasses)
    localStorage.setItem(`niro_water_${todayStr}`, newGlasses.toString())
  }

  function handleResetWater() {
    setWaterGlasses(0)
    localStorage.setItem(`niro_water_${todayStr}`, '0')
    toast('info', 'Water Reset', 'Daily water tracker reset to 0.')
  }

  // Calculation helpers
  const firstName = profile?.full_name?.split(' ')[0] || 'there'
  const plan = latestAssessment?.generated_plan

  // Health Score Calculation
  const calculateHealthScore = () => {
    if (!latestAssessment) return 60 // Base score
    let score = 65
    const bmi = plan?.bmi || 22
    if (bmi >= 18.5 && bmi <= 24.9) score += 10
    if (latestAssessment.activity_level === 'active' || latestAssessment.activity_level === 'very_active') score += 10
    if (latestAssessment.stress_level === 'low') score += 10
    if ((latestAssessment.sleep_hours || 7) >= 7) score += 5
    return Math.min(score, 95)
  }

  const healthScore = calculateHealthScore()

  const quickActions = [
    { label: 'Book Consultation', desc: 'See a specialist', icon: Calendar, href: '/patient/book', color: 'green' },
    { label: 'AI Diet Planner', desc: 'Get meal recommendations', icon: Salad, href: '/patient/diet', color: 'amber' },
    { label: 'Wellness Chatbot', desc: 'Ask remedies and tips', icon: MessageCircle, href: '/patient/chat', color: 'teal' },
    { label: 'Medicine Store', desc: 'Browse herbal medicines', icon: ShoppingBag, href: '/patient/store', color: 'blue' },
  ]

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '50vh' }}>
        <span className="spinner" style={{ width: 36, height: 36 }} />
      </div>
    )
  }

  return (
    <div>
      <DashboardHeroBanner role="patient" />
      {/* Page Header — two-line greeting block */}
      <div className="page-header">
        <div style={{ marginBottom: '4px', fontSize: '1rem', fontWeight: 500, color: 'var(--color-text-muted)', fontFamily: 'var(--font-body)' }}>
          {getGreeting()}
        </div>
        <h2 className="page-title">Welcome back, {firstName} 🌿</h2>
        <p className="page-subtitle">
          {new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {/* Metrics Row */}
      <div className="grid-4" style={{ marginBottom: 'var(--space-8)' }}>
        {/* Health Score */}
        <div className="stat-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div className="stat-card-icon green">
              <Award size={20} />
            </div>
            {latestAssessment && (
              <span className="badge badge-success">Good</span>
            )}
          </div>
          <div>
            <div className="stat-card-value">
              {latestAssessment ? `${healthScore} / 95` : '—'}
            </div>
            <div className="stat-card-label" style={{ marginBottom: '8px' }}>Health Score</div>
            {latestAssessment ? (
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{
                    width: `${(healthScore / 95) * 100}%`,
                    backgroundColor: healthScore > 75 ? 'var(--color-success)' : 'var(--color-accent)'
                  }}
                />
              </div>
            ) : (
              <Link href="/patient/diet" style={{ fontSize: '0.75rem', textDecoration: 'underline' }}>
                Complete assessment to unlock
              </Link>
            )}
          </div>
        </div>

        {/* BMI Card */}
        <div className="stat-card">
          <div className="stat-card-icon amber">
            <User size={20} />
          </div>
          <div>
            <div className="stat-card-value">{plan?.bmi ? plan.bmi : '—'}</div>
            <div className="stat-card-label">{plan?.bmi_category ? plan.bmi_category : 'Complete Assessment'}</div>
          </div>
        </div>

        {/* Today's Calories */}
        <div className="stat-card">
          <div className="stat-card-icon teal">
            <Salad size={20} />
          </div>
          <div>
            <div className="stat-card-value">{plan?.calories ? `${plan.calories} kcal` : '—'}</div>
            <div className="stat-card-label">Target Daily Calorie Plan</div>
          </div>
        </div>

        {/* Water Target */}
        <div className="stat-card">
          <div className="stat-card-icon blue">
            <Droplet size={20} />
          </div>
          <div>
            <div className="stat-card-value">{plan?.water_intake_l ? `${plan.water_intake_l} L` : '2.5 L'}</div>
            <div className="stat-card-label">Recommended Water Goal</div>
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 'var(--space-8)' }}>
        {/* Left Column: Appointments & Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
          {/* Upcoming Appointment */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Upcoming Consultations</span>
              <Link href="/patient/book" className="btn btn-outline btn-sm">Book New</Link>
            </div>
            <div className="card-body" style={{ minHeight: '230px' }}>
              {upcomingBookings.length === 0 ? (
                <div className="empty-state" style={{ padding: '20px 0' }}>
                  <Calendar size={32} className="empty-state-icon" />
                  <p className="empty-state-title">No upcoming consultations</p>
                  <p className="empty-state-text" style={{ fontSize: '0.8125rem' }}>
                    Connect with an Ayurvedic expert or Allopathic doctor.
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {upcomingBookings.map((b: any) => (
                    <div key={b.id} style={{
                      padding: '12px 16px',
                      border: '1px solid var(--color-border-light)',
                      borderRadius: 'var(--radius-md)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: 'var(--color-surface)',
                    }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--color-text)' }}>
                          Consultation ({b.booking_type === 'doctor' ? 'Doctor' : 'Expert'})
                        </div>
                        <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                          Date: {new Date(b.appointment_date).toLocaleDateString()} at {b.appointment_time}
                        </div>
                      </div>
                      <span className={`badge ${b.status === 'confirmed' ? 'badge-success' : 'badge-warning'}`}>
                        {b.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Quick Actions</span>
            </div>
            <div className="card-body">
              <div className="grid-2">
                {quickActions.map(a => (
                  <Link key={a.href} href={a.href} className={styles.quickActionCard}>
                    <div className={`stat-card-icon ${a.color}`} style={{ flexShrink: 0 }}>
                      <a.icon size={20} strokeWidth={1.75} />
                    </div>
                    <div className={styles.quickActionBody}>
                      <div className={styles.quickActionTitle}>{a.label}</div>
                      <div className={styles.quickActionDesc}>{a.desc}</div>
                    </div>
                    <ArrowRight size={16} className={styles.quickActionArrow} />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Diet Plan & Water Tracker */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
          {/* Water Intake Tracker */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Daily Hydration Log</span>
              <button className="btn btn-ghost btn-sm" onClick={handleResetWater}>Reset</button>
            </div>
            <div className="card-body" style={{ minHeight: '160px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
                <div style={{ display: 'flex', gap: '10px' }}>
                  {Array.from({ length: 8 }).map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleWaterClick(idx)}
                      style={{
                        background: idx < waterGlasses ? 'var(--color-primary)' : 'none',
                        border: '2px solid var(--color-primary)',
                        borderRadius: '50%',
                        width: '32px',
                        height: '32px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: idx < waterGlasses ? '#fff' : 'var(--color-primary)',
                        fontSize: '0.75rem',
                        fontWeight: 'bold',
                        transition: 'all 0.15s ease',
                      }}
                      aria-label={`Water glass ${idx + 1}`}
                    >
                      {idx < waterGlasses ? '✓' : idx + 1}
                    </button>
                  ))}
                </div>
                <div style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
                  You have logged <strong>{waterGlasses}</strong> of 8 glasses today.
                </div>
              </div>
            </div>
          </div>

          {/* Active Diet Plan */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Active Diet Plan Summary</span>
              {plan && (
                <Link href="/patient/diet" className="btn btn-outline btn-sm">Full Plan</Link>
              )}
            </div>
            <div className="card-body" style={{ minHeight: '230px' }}>
              {plan ? (
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.9375rem', color: 'var(--color-text)' }}>
                    Goal: {latestAssessment.goal.replace('_', ' ').toUpperCase()} ({latestAssessment.dietary_preference})
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)', marginTop: '4px' }}>
                    Dosha: {latestAssessment.ayurvedic_dosha.toUpperCase()}
                  </div>

                  <div className="divider" style={{ margin: '12px 0' }} />

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '2px' }}>
                        <span>Protein</span>
                        <span>{plan.protein_g}g</span>
                      </div>
                      <div className="progress-bar">
                        <div className="progress-fill" style={{ width: '30%', backgroundColor: 'var(--color-primary)' }} />
                      </div>
                    </div>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '2px' }}>
                        <span>Carbohydrates</span>
                        <span>{plan.carbs_g}g</span>
                      </div>
                      <div className="progress-bar">
                        <div className="progress-fill" style={{ width: '50%', backgroundColor: 'var(--color-accent)' }} />
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="empty-state" style={{ padding: '20px 0' }}>
                  <Salad size={32} className="empty-state-icon" />
                  <p className="empty-state-title">No active diet plan</p>
                  <p className="empty-state-text" style={{ fontSize: '0.8125rem' }}>
                    Generate your Ayurvedic meal structure.
                  </p>
                  <Link href="/patient/diet" className="btn btn-primary btn-sm" style={{ marginTop: '12px' }}>
                    Create Plan
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Active Medicine Orders Reminders */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">Herbal Medicine Reminders</span>
          <Link href="/patient/store" className="btn btn-outline btn-sm">Visit Store</Link>
        </div>
        <div className="card-body">
          {activeOrders.length === 0 ? (
            <div className="empty-state" style={{ padding: '20px 0' }}>
              <ShoppingBag size={32} className="empty-state-icon" />
              <p className="empty-state-title">No pending medicine orders</p>
              <p className="empty-state-text" style={{ fontSize: '0.8125rem' }}>
                Your order delivery updates and active prescription reminders will show here.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {activeOrders.map((o: any) => (
                <div key={o.id} style={{
                  padding: '12px 16px',
                  border: '1px solid var(--color-border-light)',
                  borderRadius: 'var(--radius-md)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: 'var(--color-surface)',
                }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--color-text)' }}>
                      Order #{o.id.substring(0, 8).toUpperCase()} ({o.items.length} items)
                    </div>
                    <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                      Status: {o.status.toUpperCase()} | Shipping to: {o.delivery_address}
                    </div>
                  </div>
                  <span className="badge badge-info">
                    {o.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
