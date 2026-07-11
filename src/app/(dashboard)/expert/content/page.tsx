'use client'

import { useState, useEffect } from 'react'
import { useToast } from '@/contexts/ToastContext'
import { BookOpen, Send, Tag, AlertCircle, Trash2 } from 'lucide-react'

export default function ExpertContentPage() {
  const { toast } = useToast()

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('Yoga Routine')
  const [dosha, setDosha] = useState('All')
  const [content, setContent] = useState('')
  const [articles, setArticles] = useState<any[]>([])
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    // Load previously published articles from localStorage
    const saved = localStorage.getItem('niro_expert_content')
    if (saved) {
      setArticles(JSON.parse(saved))
    } else {
      // Seed default guidelines for illustration
      const defaults = [
        { id: '1', title: 'Kapha Dosha Balancing Morning Routine', category: 'Yoga Routine', dosha: 'Kapha', content: 'Incorporate active Surya Namaskar sets, followed by stimulating breathing exercises like Kapalabhati. Avoid sleeping in late as it accumulates sluggishness.', date: '2026-07-06' },
        { id: '2', title: 'Sattvic Diet Guidelines for Pitta Pacification', category: 'Dietary Plan', dosha: 'Pitta', content: 'Focus on cooling, soothing foods. Incorporate fresh cucumbers, mint, coriander, and sweet fruits. Limit chili peppers, mustard seeds, and fried garlic.', date: '2026-07-05' }
      ]
      setArticles(defaults)
      localStorage.setItem('niro_expert_content', JSON.stringify(defaults))
    }
  }, [])

  function handlePublish(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)

    const newArticle = {
      id: Date.now().toString(),
      title,
      category,
      dosha,
      content,
      date: new Date().toISOString().split('T')[0]
    }

    const updated = [newArticle, ...articles]
    setArticles(updated)
    localStorage.setItem('niro_expert_content', JSON.stringify(updated))

    toast('success', 'Content Published', 'Your wellness plan/article has been published successfully.')
    setTitle('')
    setContent('')
    setSubmitting(false)
  }

  function handleDelete(id: string) {
    const updated = articles.filter(a => a.id !== id)
    setArticles(updated)
    localStorage.setItem('niro_expert_content', JSON.stringify(updated))
    toast('info', 'Content Deleted', 'Published plan removed.')
  }

  return (
    <div className="grid-3" style={{ alignItems: 'flex-start' }}>
      {/* Publisher Form Card */}
      <div className="card" style={{ gridColumn: 'span 1' }}>
        <div className="card-header">
          <span className="card-title">Publish Wellness Guidelines</span>
        </div>
        <div className="card-body">
          <form onSubmit={handlePublish} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            
            <div className="input-group">
              <label className="input-label">Article / Plan Title</label>
              <input
                type="text"
                className="input"
                placeholder="e.g. 10-Min Stress Relief Yoga Flow"
                value={title}
                onChange={e => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="input-group">
              <label className="input-label">Category</label>
              <select
                className="select"
                value={category}
                onChange={e => setCategory(e.target.value)}
              >
                <option value="Yoga Routine">Yoga Routine</option>
                <option value="Dietary Plan">Dietary Plan</option>
                <option value="Ayurveda Guidelines">Ayurveda Guidelines</option>
                <option value="Meditation Guide">Meditation Guide</option>
              </select>
            </div>

            <div className="input-group">
              <label className="input-label">Target Ayurvedic Dosha</label>
              <select
                className="select"
                value={dosha}
                onChange={e => setDosha(e.target.value)}
              >
                <option value="All">All Doshas</option>
                <option value="Vata">Vata</option>
                <option value="Pitta">Pitta</option>
                <option value="Kapha">Kapha</option>
              </select>
            </div>

            <div className="input-group">
              <label className="input-label">Guideline Content / Outline</label>
              <textarea
                className="textarea"
                placeholder="Detail the steps, dietary lists, poses, and timing guidelines here..."
                value={content}
                onChange={e => setContent(e.target.value)}
                required
                style={{ minHeight: '140px' }}
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Send size={14} /> {submitting ? 'Publishing...' : 'Publish Content'}
            </button>

          </form>
        </div>
      </div>

      {/* Publications Stream */}
      <div className="card" style={{ gridColumn: 'span 2' }}>
        <div className="card-header">
          <span className="card-title">My Published Material ({articles.length})</span>
        </div>
        <div className="card-body">
          {articles.length === 0 ? (
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>You have not published any guidelines yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {articles.map(a => (
                <div key={a.id} style={{
                  padding: '16px',
                  border: '1px solid var(--color-border-light)',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--color-surface)',
                  position: 'relative'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                    <div>
                      <h4 style={{ fontWeight: 600, color: 'var(--color-primary-dark)' }}>{a.title}</h4>
                      <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                        <span className="badge badge-primary">{a.category}</span>
                        <span className="badge badge-warning">Dosha: {a.dosha}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDelete(a.id)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#C0392B', padding: '4px' }}
                      aria-label="Delete publication"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', whiteSpace: 'pre-wrap', marginTop: '10px' }}>
                    {a.content}
                  </p>
                  <div style={{ fontSize: '0.75rem', color: 'var(--color-text-light)', marginTop: '8px', textAlign: 'right' }}>
                    Published on: {a.date}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
