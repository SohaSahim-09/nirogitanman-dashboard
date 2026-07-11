'use client'

import { CheckCircle2 } from 'lucide-react'

interface DashboardHeroBannerProps {
  role: 'patient' | 'doctor' | 'expert' | 'admin'
}

const BANNER_CONFIG = {
  patient: {
    badge: 'Verified Care',
    heading: 'Your Wellness Journey',
    subtext: 'Track your health, book consultations, and get personalized Ayurvedic care — all in one place.',
    bgImage: '/images/patient-banner.jpg',
  },
  expert: {
    badge: 'Verified Practitioners',
    heading: 'Grow Your Practice',
    subtext: 'Manage your consultations, connect with patients, and share your Ayurvedic expertise with thousands seeking natural care.',
    bgImage: '/images/expert-banner.jpg',
  },
  doctor: {
    badge: 'Verified Doctors',
    heading: 'Deliver Better Care, Faster',
    subtext: 'Access patient records, manage appointments, and provide expert medical guidance — all from one dashboard.',
    bgImage: '/images/doctor-banner.png',
  },
  admin: {
    badge: 'Admin Control',
    heading: 'Manage the Ecosystem',
    subtext: 'Oversee users, experts, bookings, and platform performance — all from a single powerful dashboard.',
    bgImage: '/images/admin-banner.png',
  }
}

export function DashboardHeroBanner({ role }: DashboardHeroBannerProps) {
  const config = BANNER_CONFIG[role] || BANNER_CONFIG.patient

  return (
    <div className="dashboard-hero-banner" style={{
      position: 'relative',
      width: '100%',
      minHeight: '190px',
      borderRadius: '16px',
      overflow: 'hidden',
      backgroundImage: `linear-gradient(90deg, #FCF9F2 0%, rgba(252, 249, 242, 0.96) 35%, rgba(252, 249, 242, 0.8) 60%, rgba(252, 249, 242, 0) 100%), url(${config.bgImage})`,
      backgroundSize: 'cover',
      backgroundPosition: 'right center',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      padding: '28px 36px',
      marginBottom: '24px',
      border: '1px solid #EAE3CE',
      boxShadow: '0 4px 20px rgba(45,74,52,0.04)',
      ['--bg-img-url' as any]: `url(${config.bgImage})`
    }}>
      {/* Text Container for content */}
      <div style={{ position: 'relative', zIndex: 2, maxWidth: '580px' }}>
        {/* Pill Badge */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          padding: '4px 10px',
          backgroundColor: '#E68B42', // orange accent background
          color: '#FFFFFF',
          borderRadius: '9999px',
          fontSize: '0.725rem',
          fontWeight: 700,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          marginBottom: '12px',
          boxShadow: '0 2px 4px rgba(230,139,66,0.15)'
        }}>
          <CheckCircle2 size={11} strokeWidth={3} />
          <span>{config.badge}</span>
        </div>

        {/* Heading */}
        <h1 style={{
          fontFamily: "'Playfair Display', serif",
          fontSize: '1.85rem',
          fontWeight: 700,
          color: '#26301F', // dark green text
          margin: '0 0 8px 0',
          lineHeight: '1.25'
        }}>
          {config.heading}
        </h1>

        {/* Subtext */}
        <p style={{
          fontSize: '0.875rem',
          color: '#5F6F57', // brand muted text color
          margin: 0,
          lineHeight: '1.5',
          fontFamily: "var(--font-body), sans-serif",
          fontWeight: 400
        }}>
          {config.subtext}
        </p>
      </div>
      <style>{`
        @media (max-width: 768px) {
          .dashboard-hero-banner {
            background-image: linear-gradient(90deg, #FCF9F2 0%, rgba(252, 249, 242, 0.98) 100%), var(--bg-img-url) !important;
            padding: 20px 24px !important;
            min-height: 160px !important;
          }
          .dashboard-hero-banner h1 {
            font-size: 1.45rem !important;
          }
          .dashboard-hero-banner p {
            font-size: 0.8125rem !important;
          }
        }
      `}</style>
    </div>
  )
}
