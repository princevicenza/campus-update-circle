import { useEffect, useRef, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Link } from '@tanstack/react-router';
import { toast } from 'sonner';
import {
  BookOpen,
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  FileUp,
  Headphones,
  Layers,
  MessageSquare,
  Network,
  Pause,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Square,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { pdfToText } from '@/lib/campus/pdf-text';
import {
  askStudleyTutor,
  generateStudleyAudio,
  generateStudleyFlashcards,
  generateStudleyMindMap,
  generateStudleySummary,
  gradeStudleyFeynman,
  type StudleyAudio,
  type StudleyFeynmanResult,
  type StudleyFlashcard,
  type StudleyMindMap,
  type StudleySummary,
} from '@/lib/campus/studley.functions';

type ToolTab = 'summary' | 'flashcards' | 'tutor' | 'feynman' | 'audio' | 'mindmap';

const TABS: Array<{ id: ToolTab; label: string; icon: typeof BookOpen }> = [
  { id: 'summary', label: 'Summary', icon: BookOpen },
  { id: 'flashcards', label: 'Flashcards', icon: Layers },
  { id: 'tutor', label: 'AI Tutor', icon: MessageSquare },
  { id: 'feynman', label: 'Teach-Back', icon: Brain },
  { id: 'audio', label: 'Audio Lesson', icon: Headphones },
  { id: 'mindmap', label: 'Concept Map', icon: Network },
];

const FLASHCARD_STORAGE_KEY = 'campulse-flashcards';

export function StudyToolkit({
  initialTopic = '',
  initialNotes = '',
  initialNotesName = '',
  placeholder = 'What are you studying? (e.g. CSC 201 Trees, Cell Respiration, Economics)',
}: {
  initialTopic?: string;
  initialNotes?: string;
  initialNotesName?: string;
  placeholder?: string;
}) {
  const runSummary = useServerFn(generateStudleySummary);
  const runCards = useServerFn(generateStudleyFlashcards);
  const runAudio = useServerFn(generateStudleyAudio);
  const runMap = useServerFn(generateStudleyMindMap);
  const runTutor = useServerFn(askStudleyTutor);
  const runFeynman = useServerFn(gradeStudleyFeynman);

  const [tab, setTab] = useState<ToolTab>('summary');
  const [topic, setTopic] = useState(initialTopic);
  const [notes, setNotes] = useState(initialNotes);
  const [notesName, setNotesName] = useState(initialNotesName);
  const [showNotes, setShowNotes] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [summary, setSummary] = useState<StudleySummary | null>(null);
  const [cards, setCards] = useState<StudleyFlashcard[] | null>(null);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [knownMap, setKnownMap] = useState<Record<number, boolean>>({});

  const [chat, setChat] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
  const [question, setQuestion] = useState('');

  const [teachText, setTeachText] = useState('');
  const [feynman, setFeynman] = useState<StudleyFeynmanResult | null>(null);

  const [audio, setAudio] = useState<StudleyAudio | null>(null);
  const [speaking, setSpeaking] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [rate, setRate] = useState(1);

  const [mindMap, setMindMap] = useState<StudleyMindMap | null>(null);
  const [openBranches, setOpenBranches] = useState<Record<number, boolean>>({ 0: true, 1: true });

  useEffect(() => {
    if (initialTopic && !topic) setTopic(initialTopic);
  }, [initialTopic]);

  useEffect(() => {
    if (initialNotes && !notes) {
      setNotes(initialNotes);
      setNotesName(initialNotesName);
    }
  }, [initialNotes, initialNotesName]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const ensureTopic = () => {
    const clean = topic.trim() || notesName.replace(/\.pdf$/i, '').trim();
    if (clean.length < 2) {
      toast.error('Enter a topic or upload a PDF first.');
      return null;
    }
    if (!topic.trim()) setTopic(clean);
    return clean;
  };

  const handlePdf = async (file: File) => {
    try {
      const text = await pdfToText(file);
      if (!text.trim()) {
        toast.error('Could not extract readable text from this PDF.');
        return;
      }
      setNotes(text.slice(0, 40000));
      setNotesName(file.name);
      if (!topic.trim()) setTopic(file.name.replace(/\.pdf$/i, ''));
      toast.success(`Loaded "${file.name}" (${text.length.toLocaleString()} chars).`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to read PDF.');
    }
  };

  const generateCurrentTab = async (targetTab: ToolTab = tab) => {
    const cleanTopic = ensureTopic();
    if (!cleanTopic) return;
    setBusy(true);
    try {
      if (targetTab === 'summary') {
        setSummary(await runSummary({ data: { topic: cleanTopic, notes } }));
      } else if (targetTab === 'flashcards') {
        const res = await runCards({ data: { topic: cleanTopic, notes, count: 10 } });
        setCards(res.cards);
        setCardIdx(0);
        setFlipped(false);
        setKnownMap({});
      } else if (targetTab === 'audio') {
        const res = await runAudio({ data: { topic: cleanTopic, notes } });
        setAudio(res);
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
        setSpeaking('idle');
      } else if (targetTab === 'mindmap') {
        const res = await runMap({ data: { topic: cleanTopic, notes } });
        setMindMap(res);
        const expanded: Record<number, boolean> = {};
        res.branches.forEach((_, i) => {
          expanded[i] = i < 3;
        });
        setOpenBranches(expanded);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const sendTutor = async (customQ?: string, style: 'standard' | 'eli5' | 'steps' | 'example' = 'standard') => {
    const cleanTopic = ensureTopic();
    if (!cleanTopic) return;
    const q = (customQ ?? question).trim();
    if (q.length < 2) {
      toast.error('Type a question for the AI Tutor.');
      return;
    }
    const nextHistory = [...chat, { role: 'user' as const, content: q }];
    setChat(nextHistory);
    if (!customQ) setQuestion('');
    setBusy(true);
    try {
      const res = await runTutor({
        data: { topic: cleanTopic, notes, question: q, style, history: chat.slice(-8) },
      });
      setChat([...nextHistory, { role: 'assistant', content: res.reply }]);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Tutor could not reply right now.');
    } finally {
      setBusy(false);
    }
  };

  const submitFeynman = async () => {
    const cleanTopic = ensureTopic();
    if (!cleanTopic) return;
    if (teachText.trim().length < 10) {
      toast.error('Write at least a couple of sentences explaining the topic in your own words.');
      return;
    }
    setBusy(true);
    try {
      setFeynman(
        await runFeynman({
          data: { topic: cleanTopic, notes, explanation: teachText.trim() },
        }),
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not evaluate your explanation.');
    } finally {
      setBusy(false);
    }
  };

  const saveDeckToFlashcards = () => {
    if (!cards?.length) return;
    const cleanTopic = topic.trim() || 'AI Study Deck';
    try {
      const existing = JSON.parse(localStorage.getItem(FLASHCARD_STORAGE_KEY) || '[]');
      const now = Date.now();
      const deck = {
        topic: cleanTopic,
        department: 'AI Study Tools',
        cards: cards.map((c) => ({ ...c, box: 1, due: now })),
      };
      const updated = [deck, ...(Array.isArray(existing) ? existing : [])].slice(0, 20);
      localStorage.setItem(FLASHCARD_STORAGE_KEY, JSON.stringify(updated));
      toast.success('Saved deck to My Flashcards!');
    } catch {
      toast.error('Could not save deck locally.');
    }
  };

  const toggleSpeech = () => {
    if (!audio?.script) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      toast.error('Audio playback is not supported in this browser.');
      return;
    }
    const synth = window.speechSynthesis;
    if (speaking === 'playing') {
      synth.pause();
      setSpeaking('paused');
      return;
    }
    if (speaking === 'paused') {
      synth.resume();
      setSpeaking('playing');
      return;
    }
    synth.cancel();
    const utter = new SpeechSynthesisUtterance(audio.script);
    utter.rate = rate;
    utter.onend = () => setSpeaking('idle');
    utter.onerror = () => setSpeaking('idle');
    synth.speak(utter);
    setSpeaking('playing');
  };

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeaking('idle');
  };

  const copySummary = async () => {
    if (!summary) return;
    const text = [
      summary.title,
      '',
      `TL;DR: ${summary.tldr}`,
      '',
      'Key Points:',
      ...summary.keyPoints.map((p) => `- ${p}`),
      '',
      'Key Terms:',
      ...summary.terms.map((t) => `- ${t.term}: ${t.definition}`),
      '',
      'Exam Tips:',
      ...summary.examTips.map((t) => `- ${t}`),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Study guide copied!');
    } catch {
      toast.error('Copy failed.');
    }
  };

  return (
    <div className="space-y-4">
      <section className="rounded-xl border bg-card p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="flex-1">
            <label htmlFor="study-toolkit-topic" className="sr-only">
              Course or Topic
            </label>
            <input
              id="study-toolkit-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={placeholder}
              className="field w-full"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handlePdf(f);
                e.currentTarget.value = '';
              }}
            />
            <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
              <FileUp className="mr-1.5 size-4" />
              {notesName ? 'Change PDF' : 'Upload PDF'}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setShowNotes((s) => !s)}>
              {showNotes ? 'Hide Notes' : notes ? `Notes (${notes.length.toLocaleString()} chars)` : 'Paste Notes'}
            </Button>
          </div>
        </div>

        {(showNotes || notesName) && (
          <div className="mt-3 space-y-2 border-t pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>{notesName ? `Loaded PDF: ${notesName}` : 'Optional lecture notes or textbook excerpt'}</span>
              {notes && (
                <button
                  type="button"
                  className="text-destructive underline"
                  onClick={() => {
                    setNotes('');
                    setNotesName('');
                  }}
                >
                  Clear notes
                </button>
              )}
            </div>
            {showNotes && (
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value.slice(0, 40000))}
                placeholder="Paste your lecture slide text, handout notes, or summary here..."
                className="field w-full text-sm"
              />
            )}
          </div>
        )}
      </section>

      <nav aria-label="AI Study Tools" className="flex gap-1.5 overflow-x-auto rounded-xl border bg-muted/40 p-1.5">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                active ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Icon className="size-4" />
              {t.label}
            </button>
          );
        })}
      </nav>

      {tab === 'summary' && (
        <section className="rounded-xl border bg-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">AI Summary & Cheatsheet</h2>
              <p className="text-xs text-muted-foreground">Distill any PDF or topic into key points, definitions, and exam tips.</p>
            </div>
            <div className="flex gap-2">
              {summary && (
                <Button type="button" variant="outline" size="sm" onClick={() => void copySummary()}>
                  <Copy className="mr-1.5 size-3.5" /> Copy
                </Button>
              )}
              <Button type="button" disabled={busy} onClick={() => void generateCurrentTab('summary')}>
                <Sparkles className="mr-1.5 size-4" />
                {busy ? 'Generating...' : summary ? 'Regenerate' : 'Generate Summary'}
              </Button>
            </div>
          </div>

          {summary && (
            <div className="space-y-5 border-t pt-4">
              <div className="rounded-lg bg-primary/5 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-primary">TL;DR · {summary.title}</p>
                <p className="mt-1 text-sm leading-relaxed">{summary.tldr}</p>
              </div>
              <div>
                <h3 className="text-sm font-bold">Key Takeaways</h3>
                <ul className="mt-2 space-y-1.5 text-sm">
                  {summary.keyPoints.map((pt, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="font-bold text-primary">•</span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
              {summary.terms.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold">Key Terms & Definitions</h3>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {summary.terms.map((t, i) => (
                      <div key={i} className="rounded-lg border p-3 text-sm">
                        <p className="font-semibold">{t.term}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{t.definition}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {summary.examTips.length > 0 && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-4">
                  <h3 className="text-sm font-bold">Exam Watch-Outs</h3>
                  <ul className="mt-1.5 space-y-1 text-xs sm:text-sm">
                    {summary.examTips.map((tip, i) => (
                      <li key={i}>• {tip}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {tab === 'flashcards' && (
        <section className="rounded-xl border bg-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">Instant Flashcards</h2>
              <p className="text-xs text-muted-foreground">Active-recall cards from your topic or PDF. Save any deck straight to My Flashcards.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {cards && (
                <Button type="button" variant="outline" size="sm" onClick={saveDeckToFlashcards}>
                  <CheckCircle2 className="mr-1.5 size-3.5" /> Save to /flashcards
                </Button>
              )}
              <Button type="button" disabled={busy} onClick={() => void generateCurrentTab('flashcards')}>
                <Sparkles className="mr-1.5 size-4" />
                {busy ? 'Creating...' : cards ? 'New Cards' : 'Generate 10 Cards'}
              </Button>
            </div>
          </div>

          {cards && cards.length > 0 && (
            <div className="mx-auto max-w-xl space-y-3 border-t pt-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  Card {cardIdx + 1} of {cards.length}
                </span>
                <span>
                  Mastered: {Object.values(knownMap).filter(Boolean).length}/{cards.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className="flex min-h-52 w-full flex-col items-center justify-center rounded-xl border bg-muted/30 p-6 text-center transition hover:border-primary/50"
              >
                <span className="mb-2 text-[11px] font-bold uppercase tracking-wider text-primary">
                  {flipped ? 'Answer' : 'Question / Prompt'}
                </span>
                <span className="text-base font-medium sm:text-lg">
                  {flipped ? cards[cardIdx]!.back : cards[cardIdx]!.front}
                </span>
                <span className="mt-4 text-[11px] text-muted-foreground">Tap card to flip</span>
              </button>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={cardIdx === 0}
                    onClick={() => {
                      setCardIdx((i) => Math.max(0, i - 1));
                      setFlipped(false);
                    }}
                  >
                    Prev
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={cardIdx >= cards.length - 1}
                    onClick={() => {
                      setCardIdx((i) => Math.min(cards.length - 1, i + 1));
                      setFlipped(false);
                    }}
                  >
                    Next
                  </Button>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setKnownMap((m) => ({ ...m, [cardIdx]: false }));
                      if (cardIdx < cards.length - 1) setCardIdx((i) => i + 1);
                      setFlipped(false);
                    }}
                  >
                    <RotateCcw className="mr-1 size-3.5" /> Review again
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setKnownMap((m) => ({ ...m, [cardIdx]: true }));
                      if (cardIdx < cards.length - 1) setCardIdx((i) => i + 1);
                      setFlipped(false);
                    }}
                  >
                    Knew it
                  </Button>
                </div>
              </div>
              <p className="text-center text-xs text-muted-foreground">
                Save this deck and open{' '}
                <Link to="/flashcards" className="font-semibold text-primary underline">
                  My Flashcards
                </Link>{' '}
                for spaced repetition.
              </p>
            </div>
          )}
        </section>
      )}

      {tab === 'tutor' && (
        <section className="rounded-xl border bg-card p-5 space-y-4">
          <div>
            <h2 className="text-lg font-bold">AI Tutor Chat</h2>
            <p className="text-xs text-muted-foreground">Ask anything about your topic or uploaded PDF — get simple analogies, step-by-step guides, or exam examples.</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => void sendTutor(`Explain ${topic || 'this topic'} like I'm 10 years old.`, 'eli5')}
            >
              Explain Like I'm 5
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => void sendTutor(`Break down ${topic || 'this topic'} step by step.`, 'steps')}
            >
              Step-by-Step Guide
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => void sendTutor(`Give me a realistic exam question and solution on ${topic || 'this topic'}.`, 'example')}
            >
              Exam Example
            </Button>
          </div>

          <div className="max-h-96 space-y-3 overflow-y-auto rounded-lg border bg-muted/20 p-3">
            {chat.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">
                Tap a quick button above or ask your own question below.
              </p>
            ) : (
              chat.map((m, i) => (
                <div
                  key={i}
                  className={`rounded-lg p-3 text-sm whitespace-pre-wrap ${
                    m.role === 'user' ? 'ml-8 bg-primary text-primary-foreground' : 'mr-8 border bg-background'
                  }`}
                >
                  {m.content}
                </div>
              ))
            )}
          </div>

          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void sendTutor();
            }}
          >
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask a follow-up question..."
              className="field flex-1"
            />
            <Button type="submit" disabled={busy}>
              <Send className="mr-1.5 size-4" />
              {busy ? 'Thinking...' : 'Ask'}
            </Button>
          </form>
        </section>
      )}

      {tab === 'feynman' && (
        <section className="rounded-xl border bg-card p-5 space-y-4">
          <div>
            <h2 className="text-lg font-bold">Feynman Teach-Back Mode</h2>
            <p className="text-xs text-muted-foreground">
              Explain the topic in your own simple words and get an instant grade plus the exact points you missed.
            </p>
          </div>

          <textarea
            rows={5}
            value={teachText}
            onChange={(e) => setTeachText(e.target.value)}
            placeholder="Explain this concept as if you were teaching a classmate who missed lecture..."
            className="field w-full text-sm"
          />

          <div className="flex justify-end">
            <Button type="button" disabled={busy} onClick={() => void submitFeynman()}>
              <Brain className="mr-1.5 size-4" />
              {busy ? 'Evaluating...' : 'Check My Understanding'}
            </Button>
          </div>

          {feynman && (
            <div className="space-y-4 border-t pt-4">
              <div className="flex items-center justify-between rounded-lg bg-primary/5 p-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-primary">Mastery Score</p>
                  <p className="mt-1 text-sm">{feynman.feedback}</p>
                </div>
                <span className="ml-4 shrink-0 rounded-full bg-primary px-4 py-2 text-xl font-black text-primary-foreground">
                  {feynman.score}%
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3">
                  <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">What You Nailed</p>
                  <ul className="mt-1.5 space-y-1 text-xs">
                    {feynman.nailed.length ? feynman.nailed.map((n, i) => <li key={i}>✓ {n}</li>) : <li>Keep practicing!</li>}
                  </ul>
                </div>
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
                  <p className="text-xs font-bold text-amber-700 dark:text-amber-400">Gaps / Missed Points</p>
                  <ul className="mt-1.5 space-y-1 text-xs">
                    {feynman.missed.length ? feynman.missed.map((m, i) => <li key={i}>• {m}</li>) : <li>No major gaps found!</li>}
                  </ul>
                </div>
              </div>

              <div className="rounded-lg border p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Model Explanation</p>
                <p className="mt-1.5 text-sm leading-relaxed">{feynman.improvedExplanation}</p>
              </div>
            </div>
          )}
        </section>
      )}

      {tab === 'audio' && (
        <section className="rounded-xl border bg-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">Audio Study Lesson</h2>
              <p className="text-xs text-muted-foreground">Turn any topic or PDF into a 2-minute spoken audio lesson.</p>
            </div>
            <Button type="button" disabled={busy} onClick={() => void generateCurrentTab('audio')}>
              <Headphones className="mr-1.5 size-4" />
              {busy ? 'Writing Script...' : audio ? 'Regenerate Audio' : 'Generate Audio Lesson'}
            </Button>
          </div>

          {audio && (
            <div className="space-y-4 border-t pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/30 p-4">
                <div>
                  <p className="font-bold">{audio.title}</p>
                  <p className="text-xs text-muted-foreground">{audio.durationHint} · Browser Voice Synthesis</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Playback speed"
                    value={rate}
                    onChange={(e) => setRate(Number(e.target.value))}
                    className="field h-9 text-xs"
                  >
                    <option value={0.85}>0.85x</option>
                    <option value={1}>1.0x</option>
                    <option value={1.25}>1.25x</option>
                    <option value={1.5}>1.5x</option>
                  </select>
                  <Button type="button" size="sm" onClick={toggleSpeech}>
                    {speaking === 'playing' ? (
                      <>
                        <Pause className="mr-1.5 size-4" /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="mr-1.5 size-4" /> {speaking === 'paused' ? 'Resume' : 'Listen'}
                      </>
                    )}
                  </Button>
                  {speaking !== 'idle' && (
                    <Button type="button" variant="outline" size="sm" onClick={stopSpeech}>
                      <Square className="mr-1.5 size-3.5" /> Stop
                    </Button>
                  )}
                </div>
              </div>
              <div className="rounded-lg border p-4 text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap">
                {audio.script}
              </div>
            </div>
          )}
        </section>
      )}

      {tab === 'mindmap' && (
        <section className="rounded-xl border bg-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">Concept Mind Map</h2>
              <p className="text-xs text-muted-foreground">Visual tree breaking your topic into connected subtopics and key facts.</p>
            </div>
            <Button type="button" disabled={busy} onClick={() => void generateCurrentTab('mindmap')}>
              <Network className="mr-1.5 size-4" />
              {busy ? 'Mapping...' : mindMap ? 'Rebuild Map' : 'Build Concept Map'}
            </Button>
          </div>

          {mindMap && (
            <div className="space-y-4 border-t pt-4">
              <div className="mx-auto max-w-md rounded-xl border-2 border-primary bg-primary/10 px-4 py-3 text-center font-bold">
                {mindMap.root}
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {mindMap.branches.map((branch, idx) => {
                  const isOpen = !!openBranches[idx];
                  return (
                    <div key={idx} className="rounded-xl border bg-background p-4">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setOpenBranches((o) => ({ ...o, [idx]: !o[idx] }))}
                          className="flex flex-1 items-center gap-2 text-left font-bold"
                        >
                          {isOpen ? (
                            <ChevronDown className="size-4 shrink-0 text-primary" />
                          ) : (
                            <ChevronRight className="size-4 shrink-0 text-primary" />
                          )}
                          <span>{branch.title}</span>
                        </button>
                        <button
                          type="button"
                          className="shrink-0 text-xs font-semibold text-primary underline"
                          onClick={() => {
                            setTab('tutor');
                            void sendTutor(`Explain "${branch.title}" in the context of ${mindMap.root}.`, 'standard');
                          }}
                        >
                          Ask Tutor
                        </button>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">{branch.summary}</p>
                      {isOpen && (
                        <ul className="mt-3 space-y-1.5 border-t pt-2 text-xs sm:text-sm">
                          {branch.items.map((item, j) => (
                            <li key={j} className="flex gap-2">
                              <span className="text-primary">→</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
