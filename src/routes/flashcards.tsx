import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { Shell } from '@/components/Shell';
import { SignInPrompt } from '@/components/campus/Forms';
import { useStudent } from '@/components/campus/AuthProvider';
import { Button } from '@/components/ui/button';
import { academicDepartments } from '@/lib/campus/academic/departments';
import { generateFlashcards } from '@/lib/campus/practice.functions';
import { leitner } from '@/lib/campus/practice';

export const Route = createFileRoute('/flashcards')({
  head: () => ({
    meta: [
      { title: 'Revision flashcards — My Campulse' },
      { name: 'description', content: 'Quick AI flashcards for OAU courses with spaced repetition, so the cards you miss come back sooner.' },
      { property: 'og:title', content: 'Revision flashcards — My Campulse' },
      { property: 'og:description', content: 'Two-minute revision cards for your courses.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: FlashcardsPage,
});

type Card = { front: string; back: string; box: number; due: number };
type Deck = { topic: string; department: string; cards: Card[] };
const LEVELS = ['100L', '200L', '300L', '400L', '500L', '600L'] as const;
const KEY = 'campulse-flashcards';

function FlashcardsPage() {
  const { user, ready } = useStudent();
  const gen = useServerFn(generateFlashcards);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [department, setDepartment] = useState<string>(academicDepartments[0]?.id ?? '');
  const [level, setLevel] = useState<(typeof LEVELS)[number]>('100L');
  const [topic, setTopic] = useState('');
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => { try { setDecks(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { /* ignore */ } }, []);
  const save = (d: Deck[]) => { setDecks(d); localStorage.setItem(KEY, JSON.stringify(d)); };

  const create = async () => {
    if (topic.trim().length < 2) { toast.error('Type a course code or topic.'); return; }
    setLoading(true);
    try {
      const res = await gen({ data: { department, level, topic } });
      const now = Date.now();
      const deck: Deck = { topic: topic.trim(), department: academicDepartments.find(d => d.id === department)?.name ?? '', cards: res.cards.map(c => ({ ...c, box: 1, due: now })) };
      save([deck, ...decks].slice(0, 20)); setActive(0); setFlipped(false); setTopic('');
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Could not prepare flashcards.'); }
    finally { setLoading(false); }
  };

  if (!ready) return <Shell><p className="campus-container py-12 text-sm">Loading…</p></Shell>;
  if (!user) return <Shell><div className="campus-container max-w-3xl py-12"><h1 className="mb-6 text-3xl">Flashcards</h1><SignInPrompt text="create revision flashcards" /></div></Shell>;

  if (active !== null && decks[active]) {
    const deck = decks[active]!;
    const now = Date.now();
    const dueIdx = deck.cards.findIndex(c => c.due <= now);
    const answer = (right: boolean) => {
      const cards = deck.cards.map((c, i) => i === dueIdx ? { ...c, ...leitner(c.box, right) } : c);
      save(decks.map((d, i) => i === active ? { ...d, cards } : d)); setFlipped(false);
    };
    const card = dueIdx >= 0 ? deck.cards[dueIdx]! : null;
    const dueCount = deck.cards.filter(c => c.due <= now).length;
    return <Shell><div className="campus-container max-w-xl py-8">
      <button type="button" className="text-sm underline" onClick={() => setActive(null)}>← All decks</button>
      <h1 className="mt-2 text-2xl">{deck.topic}</h1>
      <p className="text-xs text-muted-foreground">{dueCount} card{dueCount === 1 ? '' : 's'} due now · cards you know come back later, missed cards come back tomorrow</p>
      {card ? <>
        <button type="button" onClick={() => setFlipped(f => !f)} className="mt-4 flex min-h-56 w-full items-center justify-center rounded-lg border bg-card p-6 text-center text-lg">
          {flipped ? card.back : card.front}
        </button>
        <p className="mt-2 text-center text-xs text-muted-foreground">{flipped ? 'Did you know it?' : 'Tap the card to see the answer'}</p>
        {flipped && <div className="mt-3 grid grid-cols-2 gap-2"><Button variant="destructive" onClick={() => answer(false)}>Missed it</Button><Button className="bg-success text-success-foreground hover:bg-success/90" onClick={() => answer(true)}>Knew it</Button></div>}
      </> : <div className="mt-6 rounded-lg border bg-card p-6 text-center"><p className="font-semibold">All done for now!</p><p className="text-sm text-muted-foreground">Come back later — your cards will be due again.</p><Link to="/practice" className="mt-3 inline-block underline">Take a practice test</Link></div>}
    </div></Shell>;
  }

  return <Shell><div className="campus-container max-w-2xl py-8">
    <h1 className="text-3xl">Revision flashcards</h1>
    <p className="my-3 text-sm text-muted-foreground">Quick cards from your course outlines. Saved on this phone.</p>
    <div className="grid gap-3 rounded-lg border bg-card p-4">
      <select className="rounded-md border bg-background p-2 text-sm" value={department} onChange={e => setDepartment(e.target.value)} aria-label="Department">
        {academicDepartments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
      </select>
      <div className="grid grid-cols-[auto_1fr] gap-2">
        <select className="rounded-md border bg-background p-2 text-sm" value={level} onChange={e => setLevel(e.target.value as typeof level)} aria-label="Level">{LEVELS.map(l => <option key={l}>{l}</option>)}</select>
        <input className="min-w-0 rounded-md border bg-background p-2 text-sm" placeholder="Course code or topic, e.g. SOC 201" value={topic} onChange={e => setTopic(e.target.value)} maxLength={200} />
      </div>
      <Button onClick={() => void create()} disabled={loading}>{loading ? 'Preparing cards…' : 'Make 20 flashcards'}</Button>
    </div>
    <ul className="mt-6 grid gap-2">{decks.map((d, i) => { const due = d.cards.filter(c => c.due <= Date.now()).length; return <li key={i} className="flex items-center justify-between gap-2 rounded-lg border bg-card p-3">
      <button type="button" className="min-w-0 text-left" onClick={() => { setActive(i); setFlipped(false); }}><span className="block truncate font-medium">{d.topic}</span><span className="text-xs text-muted-foreground">{d.department} · {due} due</span></button>
      <Button size="sm" variant="ghost" onClick={() => save(decks.filter((_, j) => j !== i))}>Delete</Button>
    </li>; })}</ul>
  </div></Shell>;
}
