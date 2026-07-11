'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/contexts/ToastContext'
import { FileText, Send, User, Calendar, BookOpen, AlertCircle } from 'lucide-react'

export default function DoctorPrescriptionsPage() {
  const supabase = createClient()
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const [bookings, setBookings] = useState<any[]>([])

  // Selection states
  const [selectedBookingId, setSelectedBookingId] = useState('')
  const [medicines, setMedicines] = useState('')
  const [dosage, setDosage] = useState('')
  const [dietAdvice, setDietAdvice] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        setUser(user)
        fetchConfirmedBookings(user.id)
      }
    })
  }, [])

  async function fetchConfirmedBookings(userId: string) {
    setLoading(true)
    try {
      const { data } = await ((supabase as any).from('bookings') as any)
        .select('*')
        .eq('provider_id', userId)
        .in('status', ['confirmed', 'completed'])
        .order('appointment_date', { ascending: false })

      const list = data || []
      setBookings(list)
      if (list.length > 0) {
        setSelectedBookingId(list[0].id)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  async function handleIssuePrescription(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedBookingId) return
    setSubmitting(true)

    // Build prescription format
    const prescriptionText = `[PRESCRIPTION ISSUED]
Medicines: ${medicines}
Dosage Timings: ${dosage}
Ayurvedic/Dietary Guidelines: ${dietAdvice}
Issued on: ${new Date().toLocaleDateString()}`

    try {
      const { error } = await ((supabase as any).from('bookings') as any)
        .update({
          notes: prescriptionText,
          status: 'completed'
        } as any)
        .eq('id', selectedBookingId)

      if (error) throw error

      toast('success', 'Prescription Issued', 'Medical prescription details logged and appointment marked completed.')
      setMedicines('')
      setDosage('')
      setDietAdvice('')
      if (user) fetchConfirmedBookings(user.id)
    } catch (err: any) {
      toast('error', 'Issue Failed', err.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
        <span className="spinner" />
      </div>
    )
  }

  const activeBooking = bookings.find(b => b.id === selectedBookingId)

  return (
    <div style={{ maxWidth: '640px', margin: '0 auto' }}>
      <div className="page-header">
        <h2 className="page-title">Issue Digital Prescriptions 🩺</h2>
        <p className="page-subtitle">Formulate and log patient prescriptions, herbal formulas, and lifestyle advice.</p>
      </div>

      {bookings.length === 0 ? (
        <div className="card">
          <div className="card-body" style={{ textAlign: 'center', padding: '32px' }}>
            <AlertCircle size={40} className="empty-state-icon" style={{ marginBottom: '12px' }} />
            <h3 className="empty-state-title">No Eligible Appointments</h3>
            <p className="empty-state-text">You must have confirmed or ongoing appointments to write prescriptions.</p>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="card-header">
            <span className="card-title">Prescription Formulation Sheet</span>
          </div>
          <div className="card-body">
            <form onSubmit={handleIssuePrescription} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              
              <div className="input-group">
                <label className="input-label">Select Patient Consultation Slot</label>
                <select
                  className="select"
                  value={selectedBookingId}
                  onChange={e => setSelectedBookingId(e.target.value)}
                >
                  {bookings.map(b => (
                    <option key={b.id} value={b.id}>
                      Patient: {b.patient_id.substring(0, 8)}... ({b.appointment_date} @ {b.appointment_time})
                    </option>
                  ))}
                </select>
              </div>

              {activeBooking && (
                <div style={{ padding: '12px', background: 'var(--color-bg)', borderRadius: 'var(--radius-md)', fontSize: '0.8125rem' }}>
                  <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <User size={14} /> Consultation Reference ID: {activeBooking.id}
                  </div>
                  <div style={{ color: 'var(--color-text-muted)', marginTop: '4px' }}>
                    Status: <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>{activeBooking.status}</span>
                  </div>
                </div>
              )}

              <div className="input-group">
                <label className="input-label">Prescribed Medicines & Herbals</label>
                <textarea
                  className="textarea"
                  placeholder="e.g. Ashwagandha powder (100g), Triphala Churna (50g), Paracetamol (650mg)"
                  value={medicines}
                  onChange={e => setMedicines(e.target.value)}
                  required
                />
              </div>

              <div className="input-group">
                <label className="input-label">Dosage & Instruction Guidelines</label>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g. 1 capsule twice daily after meals, or twice daily with warm water"
                  value={dosage}
                  onChange={e => setDosage(e.target.value)}
                  required
                />
              </div>

              <div className="input-group">
                <label className="input-label">Ayurvedic Lifestyle & Diet Advice</label>
                <textarea
                  className="textarea"
                  placeholder="e.g. Avoid dairy products in the morning, do 15 minutes of Pranayama before breakfast."
                  value={dietAdvice}
                  onChange={e => setDietAdvice(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary" disabled={submitting}>
                <Send size={15} /> {submitting ? 'Submitting Guidelines...' : 'Log & Issue Digital Prescription'}
              </button>

            </form>
          </div>
        </div>
      )}
    </div>
  )
}
