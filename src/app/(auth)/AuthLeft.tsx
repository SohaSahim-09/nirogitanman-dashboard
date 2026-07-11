'use client'

import { Leaf, Stethoscope, Flower2 } from 'lucide-react'
import styles from './auth.module.css'

export default function AuthLeft() {
  return (
    <div className={styles.authLeft}>
      {/* Top-left compact logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', alignSelf: 'flex-start', width: '100%', paddingLeft: '16px' }}>
        <img src="/logo_circular.png" alt="Nirogitanman Logo" style={{ width: '36px', height: '36px', objectFit: 'contain' }} />
        <span style={{
          fontFamily: "'Playfair Display', serif",
          fontSize: '1.25rem',
          fontWeight: 'bold',
          color: '#ffffff',
          letterSpacing: '-0.01em'
        }}>
          Nirogitanman
        </span>
      </div>

      {/* Center: Hero text block */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '16px', maxWidth: '440px', width: '100%', margin: 'auto' }}>
        <span style={{
          fontSize: '0.85rem',
          fontWeight: 700,
          color: '#D9A441',
          letterSpacing: '0.2em',
          textTransform: 'uppercase',
          fontFamily: "'DM Sans', sans-serif"
        }}>
          AI &middot; AYURVEDA &middot; HOLISTIC WELLNESS
        </span>
        <h1 style={{
          fontFamily: "'Playfair Display', serif",
          fontSize: '2.5rem',
          fontWeight: 500,
          color: '#ffffff',
          lineHeight: '1.2',
          margin: 0,
          textShadow: '0 2px 4px rgba(0,0,0,0.2)'
        }}>
          AI-Powered<br />Holistic Health &amp; Wellness
        </h1>
      </div>

      {/* Bottom: Pillars with proper icons */}
      <div className={styles.authPillars}>
        <span className={styles.authPillar}><Leaf size={14} /> Ayurveda</span>
        <span className={styles.authPillar}><Stethoscope size={14} /> Allopathy</span>
        <span className={styles.authPillar}><Flower2 size={14} /> Yoga</span>
      </div>
    </div>
  )
}
