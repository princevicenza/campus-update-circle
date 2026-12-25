import { ArrowRight, BookOpen, Briefcase, Compass, Landmark } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { StudentCharacter } from '@/components/campus-life/StudentCharacter';
import { useCampusLife, type StudentAvatar } from '@/lib/campus-life/store';

const DEPARTMENTS = [
  'Computer Science',
  'Law',
  'Medicine & Surgery',
  'Mechanical Engineering',
  'Economics',
  'Architecture',
  'Mass Communication',
];

const HALLS = [
  'Awolowo Hall',
  'Fajuyi Hall',
  'Moremi Hall',
  'Mozambique Hall',
  'Angola Hall',
];

const SKIN_TONES = [
  { label: 'Espresso', value: '#5c3317' },
  { label: 'Bronze', value: '#8d5524' },
  { label: 'Caramel', value: '#c68642' },
  { label: 'Sand', value: '#e0ac69' },
];

const OUTFITS: StudentAvatar['outfit'][] = [
  'Dept polo',
  'Ankara native',
  'Lab coat',
  'Union blazer',
];

const HEADWEARS: StudentAvatar['headwear'][] = [
  'Low-cut',
  'Dreads',
  'Hijab',
  'Beret',
];

const ORIGINS = [
  {
    id: 'scholar' as const,
    title: 'Bookworm Scholar',
    desc: 'Strong academic start for Library & ETF TDBs.',
    stats: '3.75 CGPA · ₦PC 400 · 35 Clout',
    icon: BookOpen,
  },
  {
    id: 'hustler' as const,
    title: 'Campus Hustler',
    desc: 'Extra starting cash for Buka, gear, and side gigs.',
    stats: '3.30 CGPA · ₦PC 950 · 45 Clout',
    icon: Briefcase,
  },
  {
    id: 'unionist' as const,
    title: 'Union Politician',
    desc: 'Early reputation to climb Governance Desks fast.',
    stats: '3.40 CGPA · ₦PC 500 · 85 Clout',
    icon: Landmark,
  },
];

export function OnboardingGate({ children }: { children: ReactNode }) {
  const { onboarded, avatar, completeOnboarding } = useCampusLife();
  const [form, setForm] = useState<StudentAvatar>(avatar);
  const [origin, setOrigin] = useState<'scholar' | 'hustler' | 'unionist'>('scholar');

  if (onboarded) return <>{children}</>;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    completeOnboarding({
      avatar: { ...form, name: form.name.trim() || 'Great Ife Scholar' },
      origin,
    });
  }

  return (
    <div className="mx-auto max-w-3xl py-4">
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-border bg-card p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
          <div className="flex items-center gap-4">
            <StudentCharacter avatar={form} size={84} />
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                <Compass className="size-3.5" />
                New Student Matriculation
              </span>
              <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
                Create your Great Ife profile
              </h1>
              <p className="mt-1 text-xs text-zinc-400 sm:text-sm">
                This character represents you across the 3D campus and semester simulator.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => completeOnboarding({ avatar, origin: 'scholar' })}
            className="shrink-0 text-xs font-medium text-zinc-400 hover:text-white"
          >
            Skip
          </button>
        </div>

        {/* 1. Identity */}
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block text-xs">
            <span className="font-medium text-zinc-300">Student Name</span>
            <input
              type="text"
              required
              maxLength={32}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Tunde Balogun"
              className="mt-1.5 w-full rounded-lg border border-border bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-zinc-400"
            />
          </label>

          <label className="block text-xs">
            <span className="font-medium text-zinc-300">Department</span>
            <select
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-border bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-zinc-400"
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs">
            <span className="font-medium text-zinc-300">Starting Hall</span>
            <select
              value={form.hall}
              onChange={(e) => setForm({ ...form, hall: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-border bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-zinc-400"
            >
              {HALLS.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* 2. Background */}
        <div className="space-y-2.5">
          <span className="block text-xs font-medium text-zinc-300">
            Starting Background
          </span>
          <div className="grid gap-3 sm:grid-cols-3">
            {ORIGINS.map((o) => {
              const Icon = o.icon;
              const selected = origin === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setOrigin(o.id)}
                  className={`rounded-lg border p-3.5 text-left transition ${
                    selected
                      ? 'border-white bg-zinc-900'
                      : 'border-border bg-zinc-950/50 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <Icon className={`size-4 ${selected ? 'text-emerald-400' : 'text-zinc-400'}`} />
                    {o.title}
                  </div>
                  <p className="mt-1 text-[11px] text-zinc-400">{o.desc}</p>
                  <p className="mt-2 text-[10px] font-semibold text-emerald-400">
                    {o.stats}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Style */}
        <div className="grid gap-4 border-t border-border pt-5 sm:grid-cols-3">
          <div>
            <span className="block text-xs font-medium text-zinc-300">Skin tone</span>
            <div className="mt-2 flex gap-2">
              {SKIN_TONES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  aria-label={t.label}
                  onClick={() => setForm({ ...form, skinTone: t.value })}
                  style={{ backgroundColor: t.value }}
                  className={`size-7 rounded-full border-2 ${
                    form.skinTone === t.value ? 'border-white' : 'border-transparent'
                  }`}
                />
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-zinc-300">Outfit</span>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {OUTFITS.map((outfit) => (
                <button
                  key={outfit}
                  type="button"
                  onClick={() => setForm({ ...form, outfit })}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${
                    form.outfit === outfit
                      ? 'bg-white text-zinc-950'
                      : 'border border-border text-zinc-300'
                  }`}
                >
                  {outfit}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-zinc-300">Style</span>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {HEADWEARS.map((headwear) => (
                <button
                  key={headwear}
                  type="button"
                  onClick={() => setForm({ ...form, headwear })}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${
                    form.headwear === headwear
                      ? 'bg-white text-zinc-950'
                      : 'border border-border text-zinc-300'
                  }`}
                >
                  {headwear}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-200"
          >
            Start 100 Level <ArrowRight className="size-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
