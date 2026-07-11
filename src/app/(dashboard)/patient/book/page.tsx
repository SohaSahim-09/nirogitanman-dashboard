'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import { Calendar, Search, MapPin, Clock, Award, Star, Info, ShieldAlert, X } from 'lucide-react'
import styles from './book.module.css'

const MOCK_DOCTORS = [
  { id: 'mock-1', full_name: 'Dr. Ayesha Sharma', specialty: 'Ayurvedic Medicine', years_experience: 12, consultation_fee: 800, available_days: ['Monday','Wednesday','Friday'], bio: 'Specialises in Panchakarma therapy and Ayurvedic treatment of chronic conditions.' },
  { id: 'mock-2', full_name: 'Dr. Rahul Mehta', specialty: 'General Medicine', years_experience: 8, consultation_fee: 600, available_days: ['Tuesday','Thursday','Saturday'], bio: 'MBBS, MD. Experienced in integrating modern medicine with Ayurvedic principles.' },
  { id: 'mock-3', full_name: 'Dr. Priya Nair', specialty: 'Yoga & Naturopathy', years_experience: 15, consultation_fee: 700, available_days: ['Monday','Tuesday','Wednesday','Thursday'], bio: 'Expert in yoga therapy for chronic pain, stress disorders, and metabolic conditions.' },
  { id: 'mock-4', full_name: 'Dr. Vikram Singh', specialty: 'Allopathic Medicine', years_experience: 10, consultation_fee: 900, available_days: ['Wednesday','Friday','Saturday'], bio: 'MBBS, DNB. Specialist in lifestyle diseases, diabetes, and cardiovascular health.' }
]

// Self-hosted doctor headshots (downloaded from Unsplash to /public/images/doctors/)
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

const MOCK_EXPERTS = [
  { id: 'mock-e1', full_name: 'Priya Yogacharya', expertise_area: 'Yoga & Meditation', years_experience: 10, session_fee: 500, available_days: ['Monday','Tuesday','Thursday','Saturday'], bio: 'Certified yoga instructor, specialises in therapeutic yoga, pranayama, and meditation.' },
  { id: 'mock-e2', full_name: 'Anant Nutritionist', expertise_area: 'Ayurvedic Nutrition', years_experience: 7, session_fee: 600, available_days: ['Tuesday','Wednesday','Friday'], bio: 'Ayurvedic nutritionist helping clients achieve health through personalised diet plans.' },
  { id: 'mock-e3', full_name: 'Sita Wellness Coach', expertise_area: 'Holistic Wellness', years_experience: 9, session_fee: 450, available_days: ['Monday','Thursday','Saturday'], bio: 'Holistic wellness coach combining Ayurveda, mindfulness, and functional nutrition.' }
]

const SLOTS = ['09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM', '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM', '04:00 PM', '04:30 PM']

export default function BookConsultationPage() {
  const supabase = createClient()
  const { toast } = useToast()

  const [activeTab, setActiveTab] = useState<'doctors' | 'experts' | 'history'>('doctors')
  const [loading, setLoading] = useState(false)
  const [user, setUser] = useState<any>(null)

  // Search & Filter
  const [search, setSearch] = useState('')
  const [specialtyFilter, setSpecialtyFilter] = useState('all')

  // Providers list
  const [doctors, setDoctors] = useState<any[]>([])
  const [experts, setExperts] = useState<any[]>([])
  const [bookings, setBookings] = useState<any[]>([])

  // Booking Flow
  const [selectedProvider, setSelectedProvider] = useState<any>(null)
  const [selectedDate, setSelectedDate] = useState<string>('')
  const [selectedSlot, setSelectedSlot] = useState<string>('')
  const [bookingNotes, setBookingNotes] = useState('')
  const [bookingModal, setBookingModal] = useState(false)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        setUser(user)
        fetchData(user.id)
      }
    })
  }, [])

  async function fetchData(userId: string) {
    setLoading(true)
    try {
      // 1. Fetch Verified Doctors
      const { data: docData } = await ((supabase as any).from as any)('doctor_profiles')
        .select('*')
        .eq('verification_status', 'verified')
      setDoctors(docData && docData.length > 0 ? docData : MOCK_DOCTORS)

      // 2. Fetch Verified Experts
      const { data: expData } = await ((supabase as any).from as any)('expert_profiles')
        .select('*')
        .eq('verification_status', 'verified')
      setExperts(expData && expData.length > 0 ? expData : MOCK_EXPERTS)

      // 3. Fetch Booking History
      const { data: bData } = await ((supabase as any).from as any)('bookings')
        .select('*')
        .eq('patient_id', userId)
        .order('appointment_date', { ascending: false })
      setBookings(bData || [])

    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  // Generate next 14 days
  const getNext14Days = () => {
    const dates = []
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    const today = new Date()

    for (let i = 0; i < 14; i++) {
      const nextDate = new Date(today)
      nextDate.setDate(today.getDate() + i)
      dates.push({
        fullDate: nextDate.toISOString().split('T')[0],
        dayName: days[nextDate.getDay()],
        dayNum: nextDate.getDate(),
        month: nextDate.toLocaleString(undefined, { month: 'short' })
      })
    }
    return dates
  }

  const dateChips = getNext14Days()

  // Filter listings
  const filteredDoctors = doctors.filter(d => {
    const matchSearch = d.full_name.toLowerCase().includes(search.toLowerCase()) || d.specialty.toLowerCase().includes(search.toLowerCase())
    const matchSpecialty = specialtyFilter === 'all' || d.specialty === specialtyFilter
    return matchSearch && matchSpecialty
  })

  const filteredExperts = experts.filter(e => {
    const matchSearch = e.full_name.toLowerCase().includes(search.toLowerCase()) || e.expertise_area.toLowerCase().includes(search.toLowerCase())
    const matchSpecialty = specialtyFilter === 'all' || e.expertise_area === specialtyFilter
    return matchSearch && matchSpecialty
  })

  // Get unique specialties for filter dropdown
  const uniqueSpecialties = activeTab === 'doctors'
    ? Array.from(new Set(doctors.map(d => d.specialty)))
    : Array.from(new Set(experts.map(e => e.expertise_area)))

  function openBookingModal(provider: any) {
    setSelectedProvider(provider)
    setSelectedDate(dateChips[0].fullDate)
    setSelectedSlot('')
    setBookingNotes('')
    setBookingModal(true)
  }

  async function handleConfirmBooking() {
    if (!user || !selectedProvider || !selectedDate || !selectedSlot) {
      toast('error', 'Incomplete Details', 'Please select date, time slot, and check your profile.')
      return
    }

    setConfirming(true)
    try {
      const fee = selectedProvider.consultation_fee || selectedProvider.session_fee || 0
      const { error } = await ((supabase as any).from('bookings') as any).insert({
        patient_id: user.id,
        provider_id: selectedProvider.id.startsWith('mock') ? '00000000-0000-0000-0000-000000000000' : selectedProvider.id,
        booking_type: activeTab === 'doctors' ? 'doctor' : 'expert',
        appointment_date: selectedDate,
        appointment_time: selectedSlot,
        duration_minutes: 30,
        status: 'pending',
        notes: bookingNotes,
        consultation_fee: fee
      })

      if (error) throw error

      toast('success', 'Booking Requested', 'Your consultation booking request has been submitted.')
      setBookingModal(false)
      fetchData(user.id)
    } catch (e: any) {
      toast('error', 'Booking Failed', e.message)
    } finally {
      setConfirming(false)
    }
  }

  async function handleCancelBooking(id: string) {
    if (!confirm('Are you sure you want to cancel this appointment?')) return
    const { error } = await ((supabase as any).from as any)('bookings')
      .update({ status: 'cancelled' })
      .eq('id', id)

    if (error) {
      toast('error', 'Cancellation Failed', error.message)
    } else {
      toast('success', 'Booking Cancelled', 'Appointment cancelled successfully.')
      if (user) fetchData(user.id)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Book Consultation</h2>
        <p className="page-subtitle">Schedule video appointments with Ayurvedic practitioners and holistic wellness experts.</p>
      </div>

      <div className={styles.tabs}>
        <button className={`${styles.tab} ${activeTab === 'doctors' ? styles.active : ''}`} onClick={() => { setActiveTab('doctors'); setSpecialtyFilter('all'); }}>Doctors</button>
        <button className={`${styles.tab} ${activeTab === 'experts' ? styles.active : ''}`} onClick={() => { setActiveTab('experts'); setSpecialtyFilter('all'); }}>Experts</button>
        <button className={`${styles.tab} ${activeTab === 'history' ? styles.active : ''}`} onClick={() => setActiveTab('history')}>My Appointments ({bookings.length})</button>
      </div>

      {activeTab !== 'history' && (
        <>
          {/* Search bar */}
          <div className={styles.filterBar}>
            <div className={`input-group ${styles.searchWrapper}`}>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  className="input"
                  placeholder="Search by name, expertise..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  style={{ paddingLeft: '40px' }}
                />
                <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-light)' }} />
              </div>
            </div>
            <div className={`input-group ${styles.filterWrapper}`}>
              <select className="select" value={specialtyFilter} onChange={e => setSpecialtyFilter(e.target.value)}>
                <option value="all">All Specialties</option>
                {uniqueSpecialties.map((s, idx) => (
                  <option key={idx} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Grid listing */}
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
              <span className="spinner" />
            </div>
          ) : (
            <div>
              {activeTab === 'doctors' && filteredDoctors.length === 0 && (
                <div className="empty-state"><p className="empty-state-title">No doctors found matching filters.</p></div>
              )}
              {activeTab === 'experts' && filteredExperts.length === 0 && (
                <div className="empty-state"><p className="empty-state-title">No experts found matching filters.</p></div>
              )}

              <div className={styles.providerGrid}>
                {(activeTab === 'doctors' ? filteredDoctors : filteredExperts).map((prov, provIdx) => {
                  const fee = prov.consultation_fee || prov.session_fee
                  const field = prov.specialty || prov.expertise_area
                  const initials = prov.full_name.split(' ').map((n: string) => n[0]).join('').substring(0, 2)
                  const photoSrc = DOCTOR_PHOTOS[provIdx % DOCTOR_PHOTOS.length]

                  return (
                    <div key={prov.id} className={styles.providerCard}>
                      <div className={styles.providerHeader}>
                        <div className={styles.providerAvatar} style={{ padding: 0, overflow: 'hidden', background: 'transparent' }}>
                          <img
                            src={photoSrc}
                            alt={prov.full_name}
                            style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                            onError={(e) => {
                              // Fallback to initials if image fails
                              const target = e.currentTarget
                              target.style.display = 'none'
                              const parent = target.parentElement!
                              parent.style.background = 'var(--color-primary)'
                              parent.style.color = '#fff'
                              parent.style.fontSize = '1.125rem'
                              parent.style.fontWeight = '700'
                              parent.style.display = 'flex'
                              parent.style.alignItems = 'center'
                              parent.style.justifyContent = 'center'
                              parent.textContent = initials
                            }}
                          />
                        </div>
                        <div className={styles.providerMeta}>
                          <h4 className={styles.providerName}>{prov.full_name}</h4>
                          <span className={styles.providerSpecialty}>{field}</span>
                          <div className={styles.ratingRow}>
                            <Star size={12} fill="currentColor" /> 4.5 Rating (12+ reviews)
                          </div>
                        </div>
                      </div>

                      <p className={styles.providerBio}>{prov.bio}</p>

                      <div className="divider" style={{ margin: '8px 0' }} />

                      <div className={styles.infoRow}>
                        <span className={styles.infoLabel}>Experience</span>
                        <span className={styles.infoValue}>{prov.years_experience} Years</span>
                      </div>
                      <div className={styles.infoRow}>
                        <span className={styles.infoLabel}>Consultation Fee</span>
                        <span className={styles.infoValue}>₹{fee}</span>
                      </div>

                      <div className="divider" style={{ margin: '8px 0' }} />

                      <div className={styles.dayChips}>
                        {prov.available_days.map((d: string, idx: number) => (
                          <span key={idx} className={styles.dayChip}>{d}</span>
                        ))}
                      </div>

                      <button className="btn btn-accent" style={{ marginTop: 'auto' }} onClick={() => openBookingModal(prov)}>
                        Book Appointment
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </>
      )}

      {/* Appointment History Tab */}
      {activeTab === 'history' && (
        <div className="card">
          <div className="card-header"><span className="card-title">Booking History</span></div>
          <div className="card-body">
            {bookings.length === 0 ? (
              <div className="empty-state">
                <Calendar size={48} className="empty-state-icon" />
                <p className="empty-state-title">No appointments found</p>
                <p className="empty-state-text">Your scheduled consultations and bookings history will appear here.</p>
              </div>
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
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.map((b) => (
                      <tr key={b.id}>
                        <td className="font-semibold">{new Date(b.appointment_date).toLocaleDateString()}</td>
                        <td>{b.appointment_time}</td>
                        <td style={{ textTransform: 'capitalize' }}>{b.booking_type}</td>
                        <td>₹{b.consultation_fee}</td>
                        <td>
                          <span className={`badge ${b.status === 'confirmed' ? 'badge-success' : b.status === 'pending' ? 'badge-warning' : 'badge-default'}`}>
                            {b.status}
                          </span>
                        </td>
                        <td>
                          {b.status === 'pending' && (
                            <button className="btn btn-ghost btn-sm" style={{ color: '#C0392B' }} onClick={() => handleCancelBooking(b.id)}>
                              Cancel
                            </button>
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
      )}

      {/* Booking Modal */}
      {bookingModal && selectedProvider && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: '580px' }}>
            <div className={styles.modalHeader}>
              <h3 className="card-title">Schedule Appointment</h3>
              <button onClick={() => setBookingModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <div className={styles.modalBody}>
              <div style={{ marginBottom: '16px' }}>
                <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--color-text-muted)', fontWeight: 600 }}>Booking with</div>
                <div style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--color-text)', marginTop: '2px' }}>{selectedProvider.full_name}</div>
                <div style={{ fontSize: '0.8125rem', color: 'var(--color-primary)', fontWeight: 500 }}>{selectedProvider.specialty || selectedProvider.expertise_area}</div>
              </div>

              {/* Date selection */}
              <div style={{ marginBottom: '16px' }}>
                <label className="input-label" style={{ marginBottom: '8px', display: 'block' }}>1. Select Date</label>
                <div className={styles.dateChipsScroll}>
                  {dateChips.map((chip, idx) => {
                    const isSelected = selectedDate === chip.fullDate
                    return (
                      <button
                        key={idx}
                        className={`${styles.dateChip} ${isSelected ? styles.selected : ''}`}
                        onClick={() => { setSelectedDate(chip.fullDate); setSelectedSlot(''); }}
                      >
                        <span className={styles.dateChipDay}>{chip.dayName.substring(0, 3)}</span>
                        <span className={styles.dateChipNumber}>{chip.dayNum}</span>
                        <span className={styles.dateChipDay} style={{ fontSize: '0.625rem' }}>{chip.month}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Slots selection */}
              <div style={{ marginBottom: '20px' }}>
                <label className="input-label" style={{ marginBottom: '8px', display: 'block' }}>2. Available Time Slots (30 min)</label>
                <div className={styles.slotsGrid}>
                  {SLOTS.map((slot, idx) => {
                    const isSelected = selectedSlot === slot
                    // Mock a couple of booked slots for demo realism
                    const isBooked = idx === 2 || idx === 5 || idx === 8
                    return (
                      <button
                        key={idx}
                        disabled={isBooked}
                        className={`${styles.slotBtn} ${isSelected ? styles.selected : ''} ${isBooked ? styles.booked : ''}`}
                        onClick={() => setSelectedSlot(slot)}
                      >
                        {slot}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Booking Notes */}
              <div className="input-group" style={{ marginBottom: '20px' }}>
                <label className="input-label">Briefly describe your symptoms/goals (optional)</label>
                <textarea
                  className="textarea"
                  rows={3}
                  placeholder="e.g. chronic acidity, query about yoga for knee pain..."
                  value={bookingNotes}
                  onChange={e => setBookingNotes(e.target.value)}
                />
              </div>

              <div style={{
                background: 'var(--color-primary-light)',
                padding: '12px 16px',
                borderRadius: 'var(--radius-md)',
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.875rem'
              }}>
                <span style={{ fontWeight: 500 }}>Total Fee payable</span>
                <strong style={{ color: 'var(--color-primary-dark)' }}>₹{selectedProvider.consultation_fee || selectedProvider.session_fee}</strong>
              </div>
            </div>

            <div className={styles.modalFooter}>
              <button className="btn btn-ghost" onClick={() => setBookingModal(false)}>Cancel</button>
              <button
                className="btn btn-accent"
                disabled={confirming || !selectedDate || !selectedSlot}
                onClick={handleConfirmBooking}
              >
                {confirming ? 'Booking...' : 'Confirm Appointment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
