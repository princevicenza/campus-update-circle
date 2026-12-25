import type { StudentAvatar } from '@/lib/campus-life/store';

const OUTFIT_COLORS: Record<StudentAvatar['outfit'], { main: string; accent: string }> = {
  'Dept polo': { main: '#10b981', accent: '#047857' },
  'Ankara native': { main: '#eab308', accent: '#b45309' },
  'Lab coat': { main: '#f4f4f5', accent: '#d4d4d8' },
  'Union blazer': { main: '#1e3a8a', accent: '#facc15' },
};

export function StudentCharacter({
  avatar,
  size = 96,
  className = '',
}: {
  avatar: StudentAvatar;
  size?: number;
  className?: string;
}) {
  const colors = OUTFIT_COLORS[avatar.outfit];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      aria-label={`${avatar.name} character portrait`}
      className={`shrink-0 rounded-xl border border-border bg-zinc-950 ${className}`}
    >
      {/* Subtle studio backdrop */}
      <circle cx="48" cy="48" r="40" fill="#18181b" />

      {/* Shoulders / Outfit */}
      <path
        d="M20 92 C20 70 30 62 48 62 C66 62 76 70 76 92 Z"
        fill={colors.main}
      />
      {/* Outfit collar / accent */}
      {avatar.outfit === 'Union blazer' && (
        <path d="M40 62 L48 78 L56 62 Z" fill={colors.accent} />
      )}
      {avatar.outfit === 'Ankara native' && (
        <rect x="44" y="63" width="8" height="22" rx="2" fill={colors.accent} />
      )}
      {avatar.outfit === 'Lab coat' && (
        <path d="M48 62 L48 92" stroke={colors.accent} strokeWidth="2.5" />
      )}
      {avatar.outfit === 'Dept polo' && (
        <path d="M41 62 L48 70 L55 62" stroke={colors.accent} strokeWidth="2.5" fill="none" />
      )}

      {/* Neck */}
      <rect x="42" y="52" width="12" height="12" rx="4" fill={avatar.skinTone} />

      {/* Hijab back drape */}
      {avatar.headwear === 'Hijab' && (
        <path
          d="M26 42 C26 24 36 16 48 16 C60 16 70 24 70 42 L72 68 C62 72 34 72 24 68 Z"
          fill="#0f766e"
        />
      )}

      {/* Head */}
      <circle cx="48" cy="38" r="17" fill={avatar.skinTone} />

      {/* Eyes & Smile */}
      <circle cx="42" cy="37" r="2" fill="#18181b" />
      <circle cx="54" cy="37" r="2" fill="#18181b" />
      <path
        d="M43 44 Q48 48 53 44"
        stroke="#18181b"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />

      {/* Headwear / Hair */}
      {avatar.headwear === 'Low-cut' && (
        <path
          d="M31 35 C31 23 39 18 48 18 C57 18 65 23 65 35 C60 28 36 28 31 35 Z"
          fill="#18181b"
        />
      )}
      {avatar.headwear === 'Dreads' && (
        <g fill="#18181b">
          <path d="M31 35 C31 22 39 17 48 17 C57 17 65 22 65 35 C60 27 36 27 31 35 Z" />
          <rect x="28" y="32" width="4" height="19" rx="2" />
          <rect x="33" y="30" width="4" height="16" rx="2" />
          <rect x="59" y="30" width="4" height="16" rx="2" />
          <rect x="64" y="32" width="4" height="19" rx="2" />
        </g>
      )}
      {avatar.headwear === 'Beret' && (
        <g>
          <path
            d="M32 33 C32 24 40 20 48 20 C56 20 64 24 64 33 C58 28 38 28 32 33 Z"
            fill="#18181b"
          />
          <ellipse
            cx="50"
            cy="20"
            rx="19"
            ry="6.5"
            transform="rotate(-8 50 20)"
            fill="#dc2626"
          />
        </g>
      )}
      {avatar.headwear === 'Hijab' && (
        <path
          d="M31 36 C31 23 39 18 48 18 C57 18 65 23 65 36 C65 29 58 25 48 25 C38 25 31 29 31 36 Z"
          fill="#0d9488"
        />
      )}
    </svg>
  );
}
