'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import { generateDietPlan, type DietInput, type DietPlan } from '@/lib/ai/diet-engine'
import { Salad, ChevronRight, ChevronLeft, RefreshCw, Download, Plus, Trash2, Check, BookOpen } from 'lucide-react'
import styles from './diet.module.css'

// Self-hosted diet section photos — mapped by meal name keyword
const DIET_ICONS: Record<string, string> = {
  breakfast: '/images/diet-icons/breakfast.jpg',
  lunch:     '/images/diet-icons/lunch.jpg',
  snack:     '/images/diet-icons/snack.jpg',
  dinner:    '/images/diet-icons/dinner.jpg',
  water:     '/images/diet-icons/water.jpg',
  exercise:  '/images/diet-icons/exercise.jpg',
  ayurveda:  '/images/diet-icons/ayurveda.jpg',
  default:   '/images/diet-icons/breakfast.jpg',
}

function getMealPhoto(mealName: string): string {
  const lower = mealName.toLowerCase()
  for (const key of Object.keys(DIET_ICONS)) {
    if (lower.includes(key)) return DIET_ICONS[key]
  }
  return DIET_ICONS.default
}

export default function DietPlannerPage() {
  const supabase = createClient()
  const { toast } = useToast()

  const [activeTab, setActiveTab] = useState<'plan' | 'history'>('plan')
  const [step, setStep] = useState<number>(1)
  const [loading, setLoading] = useState(false)
  const [history, setHistory] = useState<any[]>([])
  const [selectedPlan, setSelectedPlan] = useState<DietPlan | null>(null)
  const [user, setUser] = useState<any>(null)

  // Form State
  const [age, setAge] = useState<number>(28)
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('male')
  const [height, setHeight] = useState<number>(175)
  const [weight, setWeight] = useState<number>(70)
  const [activityLevel, setActivityLevel] = useState<'sedentary' | 'light' | 'moderate' | 'active' | 'very_active'>('moderate')
  const [sleepHours, setSleepHours] = useState<number>(7)
  const [stressLevel, setStressLevel] = useState<'low' | 'moderate' | 'high'>('moderate')
  const [goal, setGoal] = useState<'weight_loss' | 'weight_gain' | 'maintain' | 'muscle_gain' | 'energy_boost'>('maintain')
  const [dietaryPreference, setDietaryPreference] = useState<'vegetarian' | 'vegan' | 'non_vegetarian' | 'eggetarian'>('vegetarian')
  const [allergies, setAllergies] = useState<string[]>([])
  const [newAllergy, setNewAllergy] = useState('')
  const [ayurvedicDosha, setAyurvedicDosha] = useState<'vata' | 'pitta' | 'kapha' | 'unknown'>('unknown')

  const [loadingStep, setLoadingStep] = useState(1)

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        setUser(user)
        fetchHistory(user.id)
      }
    })
  }, [])

  async function fetchHistory(userId: string) {
    const { data, error } = await ((supabase as any).from as any)('diet_assessments')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error(error)
    } else if (data) {
      setHistory(data)
      const savedPlan = (data as any[] | null)?.find((d: any) => d.is_saved && d.generated_plan)
      if (savedPlan) {
        setSelectedPlan(savedPlan.generated_plan as DietPlan)
      }
    }
  }

  function handleAddAllergy() {
    if (newAllergy.trim() && !allergies.includes(newAllergy.trim())) {
      setAllergies([...allergies, newAllergy.trim()])
      setNewAllergy('')
    }
  }

  function handleRemoveAllergy(index: number) {
    setAllergies(allergies.filter((_, i) => i !== index))
  }

  async function handleGenerate() {
    if (!user) return
    setLoading(true)
    setLoadingStep(1)

    const interval = setInterval(() => {
      setLoadingStep(prev => (prev >= 3 ? 3 : prev + 1))
    }, 700)

    try {
      const input: DietInput = {
        age,
        gender,
        height_cm: height,
        weight_kg: weight,
        activity_level: activityLevel,
        sleep_hours: sleepHours,
        stress_level: stressLevel,
        goal,
        dietary_preference: dietaryPreference,
        allergies,
        ayurvedic_dosha: ayurvedicDosha,
      }

      const plan = await generateDietPlan(input)

      const { error } = await ((supabase as any).from('diet_assessments') as any).insert({
        user_id: user.id,
        age,
        gender,
        height_cm: height,
        weight_kg: weight,
        activity_level: activityLevel,
        sleep_hours: sleepHours,
        stress_level: stressLevel,
        goal,
        dietary_preference: dietaryPreference,
        allergies,
        ayurvedic_dosha: ayurvedicDosha,
        generated_plan: plan,
        is_saved: true,
      })

      if (error) throw error

      setSelectedPlan(plan)
      toast('success', 'Plan Generated!', 'Your personalised Ayurvedic diet plan is ready.')
      await fetchHistory(user.id)
      setStep(4)
    } catch (e: any) {
      toast('error', 'Generation Failed', e.message || 'Please check your inputs and try again.')
    } finally {
      clearInterval(interval)
      setLoading(false)
    }
  }

  function handlePrint() {
    window.print()
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this plan?')) return
    const { error } = await ((supabase as any).from('diet_assessments') as any).delete().eq('id', id)
    if (error) {
      toast('error', 'Deletion Failed', error.message)
    } else {
      toast('success', 'Plan Deleted', 'Plan history updated.')
      if (user) await fetchHistory(user.id)
    }
  }

  return (
    <div className={styles.wizard}>
      <div className="page-header">
        <h2 className="page-title">Diet Planner</h2>
        <p className="page-subtitle">Personalised nutritional plans powered by Ayurvedic principles and metabolic formulas.</p>
      </div>

      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${activeTab === 'plan' ? styles.active : ''}`}
          onClick={() => { setActiveTab('plan'); if (selectedPlan) setStep(4); else setStep(1); }}
        >
          Create Diet Plan
        </button>
        <button
          className={`${styles.tab} ${activeTab === 'history' ? styles.active : ''}`}
          onClick={() => setActiveTab('history')}
        >
          History and Saved Plans
        </button>
      </div>

      {activeTab === 'plan' && (
        <>
          {step < 4 && !loading && (
            <div className={styles.stepBar}>
              {[1, 2, 3].map(s => (
                <div key={s} className={styles.stepItem}>
                  <div className={styles.stepItemInner}>
                    <div className={`${styles.stepCircle} ${step === s ? styles.active : step > s ? styles.done : ''}`}>
                      {step > s ? <Check size={16} /> : s}
                    </div>
                    <span className={`${styles.stepLabel} ${step === s ? styles.active : ''}`}>
                      {s === 1 ? 'Details' : s === 2 ? 'Lifestyle' : 'Goal'}
                    </span>
                  </div>
                  {s < 3 && <div className={styles.stepLine} />}
                </div>
              ))}
            </div>
          )}

          {step === 1 && !loading && (
            <div className={styles.stepCard}>
              <h3 className={styles.stepCardTitle}>Personal Details</h3>
              <div className={styles.formGrid}>
                <div className="input-group">
                  <label className="input-label">Age (years)</label>
                  <input
                    type="number"
                    className="input"
                    value={age}
                    onChange={e => setAge(parseInt(e.target.value) || 0)}
                  />
                </div>
                <div className="input-group">
                  <label className="input-label">Gender</label>
                  <select className="select" value={gender} onChange={e => setGender(e.target.value as any)}>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="input-group">
                  <label className="input-label">Height (cm)</label>
                  <input
                    type="number"
                    className="input"
                    value={height}
                    onChange={e => setHeight(parseInt(e.target.value) || 0)}
                  />
                </div>
                <div className="input-group">
                  <label className="input-label">Weight (kg)</label>
                  <input
                    type="number"
                    className="input"
                    value={weight}
                    onChange={e => setWeight(parseInt(e.target.value) || 0)}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
                <button className="btn btn-primary" onClick={() => setStep(2)}>
                  Next Step
                </button>
              </div>
            </div>
          )}

          {step === 2 && !loading && (
            <div className={styles.stepCard}>
              <h3 className={styles.stepCardTitle}>Lifestyle and Habits</h3>
              <div className={styles.formGrid}>
                <div className="input-group">
                  <label className="input-label">Daily Activity Level</label>
                  <select
                    className="select"
                    value={activityLevel}
                    onChange={e => setActivityLevel(e.target.value as any)}
                  >
                    <option value="sedentary">Sedentary (No exercise)</option>
                    <option value="light">Lightly Active (1-3 days/wk)</option>
                    <option value="moderate">Moderately Active (3-5 days/wk)</option>
                    <option value="active">Active (6-7 days/wk)</option>
                    <option value="very_active">Very Active (Athlete)</option>
                  </select>
                </div>
                <div className="input-group">
                  <label className="input-label">Average Sleep (hours)</label>
                  <input
                    type="number"
                    className="input"
                    value={sleepHours}
                    onChange={e => setSleepHours(parseFloat(e.target.value) || 0)}
                  />
                </div>
                <div className="input-group">
                  <label className="input-label">Stress Level</label>
                  <select
                    className="select"
                    value={stressLevel}
                    onChange={e => setStressLevel(e.target.value as any)}
                  >
                    <option value="low">Low</option>
                    <option value="moderate">Moderate</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div className="input-group">
                  <label className="input-label">Ayurvedic Dosha (if known)</label>
                  <select
                    className="select"
                    value={ayurvedicDosha}
                    onChange={e => setAyurvedicDosha(e.target.value as any)}
                  >
                    <option value="unknown">I do not know</option>
                    <option value="vata">Vata</option>
                    <option value="pitta">Pitta</option>
                    <option value="kapha">Kapha</option>
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '20px' }}>
                <button className="btn btn-ghost" onClick={() => setStep(1)}>
                  Back
                </button>
                <button className="btn btn-primary" onClick={() => setStep(3)}>
                  Next Step
                </button>
              </div>
            </div>
          )}

          {step === 3 && !loading && (
            <div className={styles.stepCard}>
              <h3 className={styles.stepCardTitle}>Goal and Preferences</h3>
              <div className="input-group" style={{ marginBottom: '15px' }}>
                <label className="input-label">Primary Health Goal</label>
                <div className={styles.optionGrid}>
                  {[
                    { id: 'weight_loss', label: 'Weight Loss', desc: 'Calorie deficit plan' },
                    { id: 'weight_gain', label: 'Weight Gain', desc: 'High calorie surplus' },
                    { id: 'maintain', label: 'Maintain Health', desc: 'Energy balance plan' },
                    { id: 'muscle_gain', label: 'Muscle Gain', desc: 'High protein focus' },
                    { id: 'energy_boost', label: 'Boost Energy', desc: 'Complex carbs balance' },
                  ].map(o => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setGoal(o.id as any)}
                      className={`${styles.optionCard} ${goal === o.id ? styles.selected : ''}`}
                    >
                      <span className={styles.optionCardLabel}>{o.label}</span>
                      <span className={styles.optionCardDesc}>{o.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="input-group" style={{ marginBottom: '15px' }}>
                <label className="input-label">Dietary Preference</label>
                <div className={styles.optionGrid}>
                  {[
                    { id: 'vegetarian', label: 'Vegetarian', desc: 'No meat, yes dairy' },
                    { id: 'vegan', label: 'Vegan', desc: 'Strictly plant-based' },
                    { id: 'non_vegetarian', label: 'Non-Vegetarian', desc: 'All dietary options' },
                    { id: 'eggetarian', label: 'Eggetarian', desc: 'Vegetarian + Eggs' },
                  ].map(o => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setDietaryPreference(o.id as any)}
                      className={`${styles.optionCard} ${dietaryPreference === o.id ? styles.selected : ''}`}
                    >
                      <span className={styles.optionCardLabel}>{o.label}</span>
                      <span className={styles.optionCardDesc}>{o.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="input-group">
                <label className="input-label">Food Allergies / Exclusions</label>
                <div className={styles.allergyInput}>
                  <input
                    type="text"
                    className="input"
                    placeholder="e.g. Peanuts, Gluten"
                    value={newAllergy}
                    onChange={e => setNewAllergy(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleAddAllergy()
                      }
                    }}
                  />
                  <button className="btn btn-outline" onClick={handleAddAllergy}>
                    Add
                  </button>
                </div>
                {allergies.length > 0 && (
                  <div className={styles.allergyChips}>
                    {allergies.map((a, i) => (
                      <span key={i} className={styles.allergyChip}>
                        {a}
                        <button className={styles.allergyChipRemove} onClick={() => handleRemoveAllergy(i)}>
                          x
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '20px' }}>
                <button className="btn btn-ghost" onClick={() => setStep(2)}>
                  Back
                </button>
                <button className="btn btn-accent btn-lg" onClick={handleGenerate}>
                  Generate Plan
                </button>
              </div>
            </div>
          )}

          {loading && (
            <div className={styles.stepCard}>
              <div className={styles.generatingState}>
                <div className={styles.generatingIcon}>
                  <Salad size={40} className="text-primary" />
                </div>
                <h3 className="card-title">Generating plan...</h3>
                <div className={styles.generatingSteps}>
                  <div className={`${styles.generatingStep} ${loadingStep >= 1 ? styles.done : styles.active}`}>
                    Calculating BMR & BMI
                  </div>
                  <div className={`${styles.generatingStep} ${loadingStep >= 2 ? styles.done : loadingStep === 2 ? styles.active : ''}`}>
                    Structuring Dosha balances
                  </div>
                  <div className={`${styles.generatingStep} ${loadingStep >= 3 ? styles.done : loadingStep === 3 ? styles.active : ''}`}>
                    Generating meal schedules
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 4 && selectedPlan && !loading && (
            <div>
              <div className={styles.stepCard} style={{ padding: 0, overflow: 'hidden' }}>
                <div className={styles.planHeader}>
                  <h3 className={styles.planHeaderTitle}>Your Personalised Plan</h3>
                  <div className={styles.planMetricsRow}>
                    <div className={styles.planMetric}>
                      <div className={styles.planMetricValue}>{selectedPlan.calories}</div>
                      <div className={styles.planMetricLabel}>Calories</div>
                    </div>
                    <div className={styles.planMetric}>
                      <div className={styles.planMetricValue}>{selectedPlan.bmi}</div>
                      <div className={styles.planMetricLabel}>BMI ({selectedPlan.bmi_category})</div>
                    </div>
                    <div className={styles.planMetric}>
                      <div className={styles.planMetricValue}>{selectedPlan.water_intake_l}L</div>
                      <div className={styles.planMetricLabel}>Water Goal</div>
                    </div>
                    <div className={styles.planMetric}>
                      <div className={styles.planMetricValue}>{selectedPlan.protein_g}g</div>
                      <div className={styles.planMetricLabel}>Protein Goal</div>
                    </div>
                  </div>
                </div>

                <div className="card-body">
                  <div style={{
                    padding: '15px',
                    background: 'var(--color-primary-light)',
                    borderRadius: 'var(--radius-md)',
                    borderLeft: '4px solid var(--color-primary)',
                    marginBottom: '20px',
                  }}>
                    <h4 style={{ fontWeight: 600, color: 'var(--color-primary-dark)', marginBottom: '4px' }}>
                      {selectedPlan.dosha_note}
                    </h4>
                    <p style={{ fontSize: '0.875rem', color: 'var(--color-text)', margin: 0 }}>
                      {selectedPlan.dosha_description}
                    </p>
                  </div>

                  <div className="grid-3" style={{ marginBottom: '30px' }}>
                    <div className="card">
                      <div className="card-header"><span className="card-title">Daily Nutrition Splits</span></div>
                      <div className="card-body">
                        <div className={styles.macroRow}>
                          <div className={styles.macroItem}>
                            <div className={styles.macroHeader}>
                              <span>Protein</span>
                              <span>{selectedPlan.protein_g}g</span>
                            </div>
                            <div className={styles.macroBar}>
                              <div className={styles.macroFill} style={{ width: '30%', background: 'var(--color-primary)' }} />
                            </div>
                          </div>
                          <div className={styles.macroItem}>
                            <div className={styles.macroHeader}>
                              <span>Carbs</span>
                              <span>{selectedPlan.carbs_g}g</span>
                            </div>
                            <div className={styles.macroBar}>
                              <div className={styles.macroFill} style={{ width: '50%', background: 'var(--color-accent)' }} />
                            </div>
                          </div>
                          <div className={styles.macroItem}>
                            <div className={styles.macroHeader}>
                              <span>Fats</span>
                              <span>{selectedPlan.fat_g}g</span>
                            </div>
                            <div className={styles.macroBar}>
                              <div className={styles.macroFill} style={{ width: '20%', background: 'var(--color-success)' }} />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="card">
                      <div className="card-header"><span className="card-title">Foods to Eat</span></div>
                      <div className="card-body" style={{ maxHeight: '150px', overflowY: 'auto' }}>
                        <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          {(selectedPlan.foods_to_eat || []).map((f, i) => (
                            <li key={i} style={{ fontSize: '0.875rem', color: 'var(--color-text)' }}>
                              + {f}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="card">
                      <div className="card-header"><span className="card-title">Foods to Avoid</span></div>
                      <div className="card-body" style={{ maxHeight: '150px', overflowY: 'auto' }}>
                        <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          {(selectedPlan.foods_to_avoid || []).map((f, i) => (
                            <li key={i} style={{ fontSize: '0.875rem', color: '#C0392B' }}>
                              x {f}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  <h4 className="font-heading" style={{ fontSize: '1.25rem', marginBottom: '15px' }}>Daily Meal Schedule</h4>
                  <div className={styles.mealTimeline}>
                    {(selectedPlan.meals || []).map((meal, index) => (
                      <div key={index} className={styles.mealItem}>
                        <div className={styles.mealTimeCol}>
                          <div className={styles.mealIcon} style={{ padding: 0, overflow: 'hidden', background: 'transparent', borderRadius: '10px' }}>
                            <img
                              src={getMealPhoto(meal.name)}
                              alt={meal.name}
                              style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '10px' }}
                              onError={(e) => {
                                e.currentTarget.style.display = 'none'
                                const parent = e.currentTarget.parentElement!
                                parent.style.background = 'var(--color-primary-light)'
                                parent.style.display = 'flex'
                                parent.style.alignItems = 'center'
                                parent.style.justifyContent = 'center'
                                parent.style.fontSize = '1.5rem'
                                parent.textContent = meal.icon || '🥗'
                              }}
                            />
                          </div>
                          <span className={styles.mealTime}>{meal.time}</span>
                        </div>
                        <div className={styles.mealLine} />
                        <div className={styles.mealContent}>
                          <div className={styles.mealName}>
                            {meal.name}
                            <span className={styles.mealCalories}>{meal.calories} kcal</span>
                          </div>
                          <div style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', marginTop: '4px' }}>
                            {(meal.foods || []).join(', ')}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="divider" />

                  <h4 className="font-heading" style={{ fontSize: '1.25rem', marginBottom: '15px' }}>Ayurvedic Daily Tips</h4>
                  {(selectedPlan.ayurvedic_tips || []).map((tip, idx) => (
                    <div key={idx} className={styles.tipCard} style={{ marginBottom: '10px' }}>
                      <span className={styles.tipNum}>{idx + 1}</span>
                      <div>{tip}</div>
                    </div>
                  ))}
                </div>

                <div className={styles.planActions}>
                  <button className="btn btn-outline" onClick={() => setStep(1)}>
                    <RefreshCw size={16} /> New Plan
                  </button>
                  <button className="btn btn-primary" onClick={handlePrint}>
                    Download/Print
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {activeTab === 'history' && (
        <div>
          {history.length === 0 ? (
            <div className="card">
              <div className="card-body">
                <div className="empty-state">
                  <p className="empty-state-title">No saved plans</p>
                  <p className="empty-state-text">You have not generated any diet plans yet.</p>
                </div>
              </div>
            </div>
          ) : (
            <div>
              {history.map(item => (
                <div key={item.id} className={styles.historyCard}>
                  <div>
                    <h4 style={{ fontWeight: 600 }}>
                      {item.goal.replace('_', ' ').toUpperCase()}
                      <span className={`${styles.doshaBadge} ${styles[item.ayurvedic_dosha]}`} style={{ marginLeft: '10px' }}>
                        {item.ayurvedic_dosha.toUpperCase()}
                      </span>
                    </h4>
                    <p className="text-muted text-xs" style={{ marginTop: '4px' }}>
                      {new Date(item.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setSelectedPlan(item.generated_plan as DietPlan)
                        setStep(4)
                        setActiveTab('plan')
                      }}
                    >
                      View
                    </button>
                    <button
                      className="btn btn-ghost btn-sm"
                      style={{ color: '#C0392B' }}
                      onClick={() => handleDelete(item.id)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
