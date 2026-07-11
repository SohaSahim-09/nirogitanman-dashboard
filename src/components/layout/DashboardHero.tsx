'use client'

import { CheckCircle2 } from 'lucide-react'
import styles from './DashboardHero.module.css'

interface DashboardHeroProps {
  badgeText: string
  heading: string
  subtext: string
  backgroundImage: string
}

export function DashboardHero({ badgeText, heading, subtext, backgroundImage }: DashboardHeroProps) {
  return (
    <div 
      className={styles.heroContainer} 
      style={{ backgroundImage: `url('${backgroundImage}')` }}
    >
      <div className={styles.heroOverlay} />
      <div className={styles.heroContent}>
        <div className={styles.heroBadge}>
          <span className={styles.heroBadgeIcon}>
            <CheckCircle2 size={12} strokeWidth={2.5} />
          </span>
          <span>{badgeText}</span>
        </div>
        <h2 className={styles.heroHeading}>{heading}</h2>
        <p className={styles.heroSubtext}>{subtext}</p>
      </div>
    </div>
  )
}
