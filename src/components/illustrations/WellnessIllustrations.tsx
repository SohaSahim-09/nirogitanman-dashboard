// Inline SVG wellness illustrations — sage green tones only
// Used sparingly: auth screens, empty states, onboarding, confirmations

interface IllustrationProps {
  width?: number
  height?: number
  className?: string
}

/** Lotus flower — used on login/signup screens */
export function LotusIcon({ width = 80, height = 80, className }: IllustrationProps) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Center petal */}
      <path
        d="M40 58 C40 58 28 46 28 34 C28 26 33 20 40 20 C47 20 52 26 52 34 C52 46 40 58 40 58Z"
        stroke="#2D4A34"
        strokeWidth="1.5"
        strokeLinejoin="round"
        fill="#EAF1EB"
      />
      {/* Left petal */}
      <path
        d="M40 54 C40 54 22 48 18 36 C15 27 19 19 26 17 C33 15 40 22 40 22"
        stroke="#2D4A34"
        strokeWidth="1.5"
        strokeLinejoin="round"
        fill="#EAF1EB"
      />
      {/* Right petal */}
      <path
        d="M40 54 C40 54 58 48 62 36 C65 27 61 19 54 17 C47 15 40 22 40 22"
        stroke="#2D4A34"
        strokeWidth="1.5"
        strokeLinejoin="round"
        fill="#EAF1EB"
      />
      {/* Far left petal */}
      <path
        d="M36 52 C36 52 14 52 10 40 C7 31 12 22 20 21 C28 20 36 30 36 30"
        stroke="#2D4A34"
        strokeWidth="1.3"
        strokeLinejoin="round"
        fill="none"
        opacity="0.6"
      />
      {/* Far right petal */}
      <path
        d="M44 52 C44 52 66 52 70 40 C73 31 68 22 60 21 C52 20 44 30 44 30"
        stroke="#2D4A34"
        strokeWidth="1.3"
        strokeLinejoin="round"
        fill="none"
        opacity="0.6"
      />
      {/* Stem */}
      <path
        d="M40 58 C40 58 40 66 40 70"
        stroke="#2D4A34"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Leaf left */}
      <path
        d="M40 65 C40 65 30 62 26 68"
        stroke="#2D4A34"
        strokeWidth="1.3"
        strokeLinecap="round"
        fill="none"
      />
      {/* Leaf right */}
      <path
        d="M40 65 C40 65 50 62 54 68"
        stroke="#2D4A34"
        strokeWidth="1.3"
        strokeLinecap="round"
        fill="none"
      />
      {/* Water line */}
      <path
        d="M20 70 Q40 66 60 70"
        stroke="#4A8B7F"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
        opacity="0.5"
      />
    </svg>
  )
}

/** Leaf motif — used on empty states */
export function LeafMotif({ width = 120, height = 100, className }: IllustrationProps) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 120 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Main leaf */}
      <path
        d="M60 85 C60 85 20 65 18 35 C16 10 35 5 50 12 C55 14 60 18 60 18 C60 18 65 14 70 12 C85 5 104 10 102 35 C100 65 60 85 60 85Z"
        stroke="#2D4A34"
        strokeWidth="1.5"
        strokeLinejoin="round"
        fill="#EAF1EB"
      />
      {/* Center vein */}
      <path
        d="M60 85 L60 18"
        stroke="#2D4A34"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.7"
      />
      {/* Side veins left */}
      <path d="M60 35 L38 26" stroke="#2D4A34" strokeWidth="0.9" strokeLinecap="round" opacity="0.5" />
      <path d="M60 48 L32 42" stroke="#2D4A34" strokeWidth="0.9" strokeLinecap="round" opacity="0.5" />
      <path d="M60 61 L36 58" stroke="#2D4A34" strokeWidth="0.9" strokeLinecap="round" opacity="0.5" />
      {/* Side veins right */}
      <path d="M60 35 L82 26" stroke="#2D4A34" strokeWidth="0.9" strokeLinecap="round" opacity="0.5" />
      <path d="M60 48 L88 42" stroke="#2D4A34" strokeWidth="0.9" strokeLinecap="round" opacity="0.5" />
      <path d="M60 61 L84 58" stroke="#2D4A34" strokeWidth="0.9" strokeLinecap="round" opacity="0.5" />
      {/* Small decorative leaves */}
      <path
        d="M22 45 C22 45 10 40 12 30 C14 22 22 22 26 28 C28 31 22 45 22 45Z"
        stroke="#2D4A34"
        strokeWidth="1.2"
        fill="none"
        opacity="0.45"
      />
      <path
        d="M98 45 C98 45 110 40 108 30 C106 22 98 22 94 28 C92 31 98 45 98 45Z"
        stroke="#2D4A34"
        strokeWidth="1.2"
        fill="none"
        opacity="0.45"
      />
    </svg>
  )
}

/** Meditation pose — used on AI diet planner welcome */
export function MeditationPose({ width = 100, height = 110, className }: IllustrationProps) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 100 110"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Head */}
      <circle cx="50" cy="18" r="11" stroke="#2D4A34" strokeWidth="1.5" fill="#EAF1EB" />
      {/* Body — seated */}
      <path
        d="M50 29 L50 58"
        stroke="#2D4A34"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Left arm (raised slightly, mudra) */}
      <path
        d="M50 38 C50 38 34 34 30 42 C28 47 32 50 35 49"
        stroke="#2D4A34"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
      />
      {/* Right arm (raised slightly, mudra) */}
      <path
        d="M50 38 C50 38 66 34 70 42 C72 47 68 50 65 49"
        stroke="#2D4A34"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
      />
      {/* Left leg (lotus) */}
      <path
        d="M50 58 C50 58 38 60 28 68 C22 73 24 82 32 82 C40 82 50 75 50 75"
        stroke="#2D4A34"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
      />
      {/* Right leg (lotus) */}
      <path
        d="M50 58 C50 58 62 60 72 68 C78 73 76 82 68 82 C60 82 50 75 50 75"
        stroke="#2D4A34"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
      />
      {/* Base/ground */}
      <path
        d="M22 84 Q50 80 78 84"
        stroke="#2D4A34"
        strokeWidth="1.3"
        strokeLinecap="round"
        fill="none"
        opacity="0.5"
      />
      {/* Aura circles */}
      <circle cx="50" cy="18" r="18" stroke="#2D4A34" strokeWidth="0.7" strokeDasharray="3 4" opacity="0.3" />
      <circle cx="50" cy="18" r="25" stroke="#2D4A34" strokeWidth="0.5" strokeDasharray="2 5" opacity="0.18" />
      {/* Small sparkles */}
      <path d="M18 20 L20 18 L22 20 L20 22Z" fill="#D9A54A" opacity="0.6" />
      <path d="M76 14 L78 12 L80 14 L78 16Z" fill="#D9A54A" opacity="0.6" />
      <path d="M12 38 L14 36 L16 38 L14 40Z" fill="#2D4A34" opacity="0.4" />
    </svg>
  )
}

/** Plant/herb icon — used on confirmation/success screens */
export function PlantIcon({ width = 64, height = 72, className }: IllustrationProps) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 64 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Pot */}
      <path
        d="M18 52 L20 64 L44 64 L46 52Z"
        stroke="#2D4A34"
        strokeWidth="1.5"
        strokeLinejoin="round"
        fill="#EFE9DC"
      />
      <path
        d="M16 50 L48 50"
        stroke="#2D4A34"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Stem */}
      <path
        d="M32 50 L32 28"
        stroke="#2D4A34"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Main leaf */}
      <path
        d="M32 36 C32 36 20 32 16 20 C28 14 38 22 32 36Z"
        stroke="#2D4A34"
        strokeWidth="1.3"
        strokeLinejoin="round"
        fill="#EAF1EB"
        opacity="0.9"
      />
      {/* Right leaf */}
      <path
        d="M32 42 C32 42 44 38 48 26 C36 20 26 28 32 42Z"
        stroke="#2D4A34"
        strokeWidth="1.3"
        strokeLinejoin="round"
        fill="#EAF1EB"
        opacity="0.9"
      />
      {/* Top leaf */}
      <path
        d="M32 28 C32 28 28 18 32 10 C36 18 32 28 32 28Z"
        stroke="#2D4A34"
        strokeWidth="1.3"
        strokeLinejoin="round"
        fill="#EAF1EB"
      />
      {/* Vein details */}
      <path d="M28 30 L24 23" stroke="#2D4A34" strokeWidth="0.8" strokeLinecap="round" opacity="0.5" />
      <path d="M37 37 L42 30" stroke="#2D4A34" strokeWidth="0.8" strokeLinecap="round" opacity="0.5" />
    </svg>
  )
}
