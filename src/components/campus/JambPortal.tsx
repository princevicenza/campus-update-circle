import { useEffect, useRef, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Link } from '@tanstack/react-router';
import {
  Award,
  BookOpen,
  Calculator,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileUp,
  Flag,
  GraduationCap,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
  XCircle,
} from 'lucide-react';
import { Shell } from '@/components/Shell';
import { PageIntro } from '@/components/campus/Forms';
import { Button } from '@/components/ui/button';
import { useStudent } from '@/components/campus/AuthProvider';
import { ScoreShare } from '@/components/campus/ScoreShare';
import { Leaderboard } from '@/components/campus/Leaderboard';
import { generateJambQuestions, fetchPastJambQuestions } from '@/lib/campus/jamb.functions';
import { pdfToText } from '@/lib/campus/pdf-text';
import { supabase } from '@/integrations/supabase/client';
import { gradeInfo, topicBreakdown, weakTopics, type TopicStats } from '@/lib/campus/practice';
import {
  deletePack,
  listPacks,
  queueAttempt,
  savePack,
  syncQueue,
  type OfflinePack,
} from '@/lib/campus/offline-practice';
import {
  estimateOauAggregate,
  JAMB_NOVEL,
  JAMB_SUBJECTS,
  JAMB_YEARS,
  jambCoachFeedback,
  OAU_COURSE_TARGETS,
  OLEVEL_POINTS,
  scoreJambMock,
  starterQuestionsFor,
  type JambMockResult,
  type JambQuestion,
  type OLevelGrade,
} from '@/lib/campus/jamb';
import { toast } from 'sonner';

type Tab = 'overview' | 'practice' | 'mock' | 'syllabus';
type SavedMock = {
  id: string;
  date: string;
  course: string;
  totalScore: number;
  maxScore: number;
  bySubject: JambMockResult['bySubject'];
};

const HISTORY_KEY = 'campulse_jamb_mocks_v1';
const SYLLABUS_KEY = 'campulse_jamb_syllabus_v1';
const GRADE_LIST = Object.keys(OLEVEL_POINTS) as OLevelGrade[];

const formatTimer = (sec: number) => {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export function JambPortal() {
  const { user } = useStudent();
  const genAi = useServerFn(generateJambQuestions);
  const fetchPast = useServerFn(fetchPastJambQuestions);

  const [tab, setTab] = useState<Tab>('overview');
  const [selectedFaculty, setSelectedFaculty] = useState<string>('');
  const [targetId, setTargetId] = useState(OAU_COURSE_TARGETS[0]!.id);
  const target = OAU_COURSE_TARGETS.find((c) => c.id === targetId) ?? OAU_COURSE_TARGETS[0]!;
  const [subjects, setSubjects] = useState<string[]>(target.subjects);
  const facultiesList = [...new Set(OAU_COURSE_TARGETS.map((c) => c.faculty))];
  const filteredCourses = selectedFaculty
    ? OAU_COURSE_TARGETS.filter((c) => c.faculty === selectedFaculty)
    : OAU_COURSE_TARGETS;

  // Saved progress + offline packs
  const [history, setHistory] = useState<SavedMock[]>([]);
  const [revised, setRevised] = useState<Record<string, boolean>>({});
  const [packs, setPacks] = useState<OfflinePack[]>([]);

  // Aggregate estimator state
  const [calcUtme, setCalcUtme] = useState(265);
  const [calcGrades, setCalcGrades] = useState<OLevelGrade[]>(['A1', 'B2', 'B2', 'B3', 'B3']);
  const [calcPost, setCalcPost] = useState(72);

  // Practice / Mock session state
  const [practiceSubject, setPracticeSubject] = useState<string>('Use of English');
  const [practiceTopic, setPracticeTopic] = useState<string>('');
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [notes, setNotes] = useState('');
  const [notesName, setNotesName] = useState('');
  const [qs, setQs] = useState<JambQuestion[] | null>(null);
  const [sessionMode, setSessionMode] = useState<'practice' | 'mock'>('practice');
  const [picks, setPicks] = useState<(number | null)[]>([]);
  const picksRef = useRef<(number | null)[]>([]);
  const [flagged, setFlagged] = useState<boolean[]>([]);
  const [revealed, setRevealed] = useState<boolean[]>([]);
  const [current, setCurrent] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [mockResult, setMockResult] = useState<JambMockResult | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [busyAi, setBusyAi] = useState(false);

  // Built-in CBT calculator modal
  const [showCalc, setShowCalc] = useState(false);
  const [calcExpr, setCalcExpr] = useState('');

  const refreshPacks = () =>
    listPacks()
      .then((all) => setPacks(all.filter((p) => p.course_code.startsWith('JAMB:'))))
      .catch(() => {});

  useEffect(() => {
    try {
      const rawH = localStorage.getItem(HISTORY_KEY);
      if (rawH) setHistory(JSON.parse(rawH) as SavedMock[]);
      const rawS = localStorage.getItem(SYLLABUS_KEY);
      if (rawS) setRevised(JSON.parse(rawS) as Record<string, boolean>);
    } catch {
      // ignore storage errors
    }
    void refreshPacks();
  }, []);

  useEffect(() => {
    if (!user || !navigator.onLine) return;
    void syncQueue(async (a) => {
      const { error } = await supabase.from('practice_attempts').insert({ ...a, user_id: user.id, id: undefined } as never);
      return !error;
    })
      .then((n) => {
        if (n) toast.success(`${n} offline JAMB test${n > 1 ? 's' : ''} synced to your account.`);
      })
      .catch(() => {});
  }, [user]);

  function chooseCourse(id: string) {
    setTargetId(id);
    const found = OAU_COURSE_TARGETS.find((c) => c.id === id);
    if (found) setSubjects(found.subjects);
  }

  function toggleSubject(name: string) {
    if (name === 'Use of English') return;
    setSubjects((prev) => {
      if (prev.includes(name)) return prev.filter((s) => s !== name);
      if (prev.length >= 4) {
        toast.info('JAMB allows 4 subjects (Use of English + 3 others). Deselect one first.');
        return prev;
      }
      return [...prev, name];
    });
  }

  function startSession(mode: 'practice' | 'mock', list: JambQuestion[], official180 = false) {
    if (!list.length) {
      toast.error('No past questions match that filter yet. Try "All years" or generate with AI.');
      return;
    }
    const emptyPicks = list.map(() => null);
    picksRef.current = emptyPicks;
    setPicks(emptyPicks);
    setFlagged(list.map(() => false));
    setRevealed(list.map(() => false));
    setQs(list);
    setSessionMode(mode);
    setCurrent(0);
    setSubmitted(false);
    setMockResult(null);
    if (mode === 'mock') {
      setSecondsLeft(official180 ? 120 * 60 : Math.max(10 * 60, list.length * 45));
      setTab('mock');
    } else {
      setTab('practice');
    }
  }

  function startStarter(mode: 'practice' | 'mock', subj?: string, topic = '') {
    const activeSubjects = mode === 'practice' ? [subj || practiceSubject] : subjects;
    const list = starterQuestionsFor(activeSubjects, topic, mode === 'mock' ? 5 : 10, selectedYear);
    startSession(mode, list);
  }

  async function startAloc(mode: 'practice' | 'mock') {
    setBusyAi(true);
    try {
      const activeSubjects = mode === 'practice' ? [practiceSubject] : subjects;
      const res = await fetchPast({
        data: {
          subjects: activeSubjects,
          countPerSubject: mode === 'practice' ? 15 : 20,
          year: selectedYear,
          topic: mode === 'practice' ? practiceTopic : '',
        },
      });
      const labels: Record<string, string> = {
        aloc: 'ALOC Past Questions',
        sdash: 'SdashAPI Past Questions',
        myquest: 'MyQuest Past Questions',
        gemini: 'Gemini AI Practice (API fallback)',
        starter: 'Built-in Starter Bank (fallback)',
      };
      toast.success(`Loaded ${res.questions.length} questions from ${labels[res.source] ?? res.source}.`);
      startSession(mode, res.questions);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not fetch past questions.');
    } finally {
      setBusyAi(false);
    }
  }

  async function startAi(mode: 'practice' | 'mock', official180 = false) {
    if (!user) {
      toast.info('Sign in first to generate AI JAMB questions or upload a Past Questions PDF.');
      return;
    }
    setBusyAi(true);
    try {
      const activeSubjects = mode === 'practice' ? [practiceSubject] : subjects;
      const res = await genAi({
        data: {
          subjects: activeSubjects,
          countPerSubject: mode === 'practice' ? 8 : 10,
          official180,
          topic: mode === 'practice' ? practiceTopic : '',
          year: selectedYear,
          notes,
          mode,
        },
      });
      startSession(mode, res.questions, official180);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not generate questions right now.');
    } finally {
      setBusyAi(false);
    }
  }

  async function saveCurrentAsOfflinePack() {
    if (!qs?.length) return;
    const label =
      sessionMode === 'mock'
        ? `JAMB: 4-Subject Mock${selectedYear ? ` (${selectedYear})` : ''}`
        : `JAMB: ${practiceSubject}${selectedYear ? ` (${selectedYear})` : ''}`;
    const pack: OfflinePack = {
      id: `jamb-${Date.now()}`,
      course_code: label,
      department: target.course,
      level: 'UTME',
      phase: 1,
      credit_units: 4,
      savedAt: Date.now(),
      questions: qs.map((q) => ({
        q: q.q,
        options: q.options,
        answer: q.answer,
        explanation: q.explanation,
        source: q.examDate || q.subject,
        topic: `${q.subject} · ${q.topic}`,
      })),
    };
    await savePack(pack);
    await refreshPacks();
    toast.success(`Saved "${label}" for offline practice.`);
  }

  function loadOfflinePack(pack: OfflinePack) {
    const restored: JambQuestion[] = pack.questions.map((pq, i) => {
      const [subjPart, topicPart] = (pq.topic ?? '').split(' · ');
      return {
        id: `${pack.id}-${i}`,
        subject: subjPart || 'Use of English',
        topic: topicPart || 'Offline Pack',
        examDate: pq.source || 'Offline Pack',
        sourceKind: 'past',
        q: pq.q,
        options: pq.options as [string, string, string, string],
        answer: pq.answer as 0 | 1 | 2 | 3,
        explanation: pq.explanation,
      };
    });
    startSession(restored.length >= 12 ? 'mock' : 'practice', restored);
  }

  async function handlePdfUpload(file: File | undefined) {
    if (!file) return;
    try {
      const text = await pdfToText(file);
      if (!text.trim()) {
        toast.error('Could not read text from that PDF.');
        return;
      }
      setNotes(text.slice(0, 40000));
      setNotesName(file.name);
      toast.success(`Loaded "${file.name}" — click Generate to create questions from it.`);
    } catch {
      toast.error('Could not parse that PDF file.');
    }
  }

  function pickOption(idx: number, opt: number) {
    if (submitted) return;
    if (sessionMode === 'practice' && revealed[idx]) return;
    const next = [...picksRef.current];
    next[idx] = opt;
    picksRef.current = next;
    setPicks(next);
    if (sessionMode === 'practice') {
      setRevealed((r) => r.map((v, i) => (i === idx ? true : v)));
    }
  }

  function finishMock() {
    if (!qs || submitted) return;
    const result = scoreJambMock(qs, picksRef.current);
    setMockResult(result);
    setSubmitted(true);

    const entry: SavedMock = {
      id: crypto.randomUUID(),
      date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
      course: target.course,
      totalScore: result.totalScore,
      maxScore: result.maxScore,
      bySubject: result.bySubject,
    };
    const nextHistory = [entry, ...history].slice(0, 10);
    setHistory(nextHistory);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(nextHistory));
    } catch {
      // ignore
    }

    // Cloud sync to Supabase practice_attempts (for Leaderboard & cross-device history)
    if (user) {
      const topicStats: TopicStats = {};
      for (const s of result.bySubject) {
        topicStats[s.subject] = { right: s.correct, total: s.total };
      }
      const attemptPayload = {
        course_code: 'JAMB UTME',
        department: target.course,
        level: 'UTME',
        credit_units: 4,
        percent: result.percent,
        grade: gradeInfo(result.percent).letter,
        phase: 1,
        topic_stats: topicStats,
        total_questions: qs.length,
        correct_count: qs.length - result.missedIndexes.length,
      };
      if (navigator.onLine) {
        void supabase
          .from('practice_attempts')
          .insert({ ...attemptPayload, user_id: user.id } as never)
          .then(({ error }) => {
            if (error) void queueAttempt({ id: crypto.randomUUID(), ...attemptPayload, created_at: new Date().toISOString() });
          });
      } else {
        void queueAttempt({ id: crypto.randomUUID(), ...attemptPayload, created_at: new Date().toISOString() });
      }
    }
  }

  useEffect(() => {
    if (sessionMode !== 'mock' || !qs || submitted) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          finishMock();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [sessionMode, qs, submitted]);

  function toggleRevised(subject: string, topic: string) {
    const key = `${subject}::${topic}`;
    const next = { ...revised, [key]: !revised[key] };
    setRevised(next);
    try {
      localStorage.setItem(SYLLABUS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  function evaluateCalc() {
    const cleaned = calcExpr.replace(/[^0-9+\-*/().%\s]/g, '');
    if (!cleaned.trim()) return;
    try {
      const val = Function(`"use strict"; return (${cleaned})`)() as number;
      if (typeof val === 'number' && Number.isFinite(val)) setCalcExpr(String(Math.round(val * 10000) / 10000));
    } catch {
      toast.error('Invalid calculation');
    }
  }

  useEffect(() => {
    if (!qs || submitted) return;
    if (tab !== 'practice' && tab !== 'mock') return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key.toLowerCase();
      if (k === 'a' || k === '1') pickOption(current, 0);
      else if (k === 'b' || k === '2') pickOption(current, 1);
      else if (k === 'c' || k === '3') pickOption(current, 2);
      else if (k === 'd' || k === '4') pickOption(current, 3);
      else if (k === 'n' || e.key === 'ArrowRight') setCurrent((c) => Math.min(qs.length - 1, c + 1));
      else if (k === 'p' || e.key === 'ArrowLeft') setCurrent((c) => Math.max(0, c - 1));
      else if (k === 'f') setFlagged((f) => f.map((v, i) => (i === current ? !v : v)));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [qs, submitted, tab, current]);

  const agg = estimateOauAggregate(calcUtme, calcGrades, calcPost);
  const bestMock = history.reduce((best, h) => Math.max(best, h.totalScore), 0);
  const revisedCount = Object.values(revised).filter(Boolean).length;
  const activeQuestion = qs?.[current];
  const practiceTopics = JAMB_SUBJECTS.find((s) => s.name === practiceSubject)?.topics ?? [];

  return (
    <Shell>
      <div className="campus-container max-w-5xl">
        <PageIntro
          eyebrow="JAMB UTME PORTAL · JAMBITES"
          title="Prepare for JAMB & OAU admission."
          description="Practice dated JAMB UTME past questions, sit timed 4-subject CBT mock exams, check OAU subject combinations, save offline packs, and estimate your admission aggregate."
        />

        {/* Portal navigation tabs */}
        <div role="tablist" className="mb-8 flex flex-wrap gap-2 border-b border-border pb-4">
          {[
            { id: 'overview', label: 'Overview & OAU Target', icon: Target },
            { id: 'practice', label: 'Practice Questions', icon: BookOpen },
            { id: 'mock', label: 'CBT Mock Exam', icon: Clock },
            { id: 'syllabus', label: 'Syllabus Tracker', icon: Award },
          ].map((t) => (
            <Button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              variant={tab === t.id ? 'default' : 'outline'}
              size="sm"
              onClick={() => setTab(t.id as Tab)}
            >
              <t.icon className="size-4" />
              {t.label}
            </Button>
          ))}
        </div>

        {/* OVERVIEW TAB */}
        {tab === 'overview' && (
          <div className="space-y-8">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg border border-border bg-card p-5">
                <p className="text-xs font-semibold text-muted-foreground">Target OAU Course</p>
                <p className="mt-2 text-lg font-bold">{target.course}</p>
                <p className="mt-1 text-xs text-primary">Target UTME: {target.targetUtme}+ / 400</p>
              </div>
              <div className="rounded-lg border border-border bg-card p-5">
                <p className="text-xs font-semibold text-muted-foreground">Mock Exams Taken</p>
                <p className="mt-2 text-2xl font-bold">{history.length}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {bestMock ? `Best score: ${bestMock}` : 'Sit your first CBT mock today'}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-card p-5">
                <p className="text-xs font-semibold text-muted-foreground">Syllabus Topics Revised</p>
                <p className="mt-2 text-2xl font-bold">{revisedCount}</p>
                <p className="mt-1 text-xs text-muted-foreground">Saved automatically on this device</p>
              </div>
            </div>

            {/* Course & Subject Combination */}
            <section className="rounded-xl border border-border bg-secondary/30 p-6">
              <div className="flex items-center gap-2 text-xs font-bold uppercase text-primary">
                <GraduationCap className="size-4" />
                <span>OAU Course & JAMB Subject Combination</span>
              </div>
              <div className="mt-4 grid gap-4 md:grid-cols-3">
                <label className="block text-xs font-semibold">
                  Filter by OAU Faculty
                  <select
                    className="field mt-2"
                    value={selectedFaculty}
                    onChange={(e) => {
                      const fac = e.target.value;
                      setSelectedFaculty(fac);
                      const first = (fac ? OAU_COURSE_TARGETS.filter((c) => c.faculty === fac) : OAU_COURSE_TARGETS)[0];
                      if (first) chooseCourse(first.id);
                    }}
                  >
                    <option value="">All 12 Faculties ({OAU_COURSE_TARGETS.length} courses)</option>
                    {facultiesList.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs font-semibold">
                  Select target OAU course
                  <select className="field mt-2" value={targetId} onChange={(e) => chooseCourse(e.target.value)}>
                    {filteredCourses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.course} ({c.faculty})
                      </option>
                    ))}
                  </select>
                </label>
                <div className="rounded-lg border border-border bg-background p-4 text-xs">
                  <p className="font-semibold text-foreground">O&apos;Level Requirement</p>
                  <p className="mt-1 leading-relaxed text-muted-foreground">{target.oLevelNote}</p>
                </div>
              </div>

              <div className="mt-5">
                <p className="text-xs font-semibold">Your 4 JAMB Subjects ({subjects.length}/4)</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {JAMB_SUBJECTS.map((s) => {
                    const active = subjects.includes(s.name);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => toggleSubject(s.name)}
                        className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border bg-background text-foreground hover:bg-secondary'
                        }`}
                      >
                        {s.name}
                        {s.mandatory ? ' (Required)' : ''}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <Button onClick={() => startStarter('mock')} disabled={subjects.length !== 4}>
                  <Play className="size-4" />
                  Start Quick CBT Mock ({subjects.length} subjects)
                </Button>
                <Button variant="outline" onClick={() => setTab('practice')}>
                  <BookOpen className="size-4" />
                  Practice by Subject
                </Button>
              </div>
            </section>

            {/* Offline Saved JAMB Packs */}
            {packs.length > 0 && (
              <section className="rounded-xl border border-border bg-card p-6">
                <h2 className="text-lg font-bold">Saved Offline JAMB Packs</h2>
                <p className="mt-1 text-xs text-muted-foreground">Stored on your device for offline practice.</p>
                <div className="mt-4 space-y-2">
                  {packs.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border px-4 py-3 text-xs"
                    >
                      <div>
                        <span className="font-semibold">{p.course_code}</span>
                        <span className="ml-2 text-muted-foreground">· {p.questions.length} questions</span>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => loadOfflinePack(p)}>
                          Open
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label="Delete offline pack"
                          onClick={async () => {
                            await deletePack(p.id);
                            await refreshPacks();
                          }}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* OAU Aggregate Calculator */}
            <section className="rounded-xl border border-border bg-card p-6">
              <div className="flex items-center gap-2 text-xs font-bold uppercase text-primary">
                <Calculator className="size-4" />
                <span>OAU Admission Aggregate Estimator</span>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Estimate your 100-point screening aggregate from your UTME score, 5 O&apos;Level grades, and Post-UTME score.
              </p>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <label className="block text-xs font-semibold">
                  UTME Score (0–400)
                  <input
                    type="number"
                    min={0}
                    max={400}
                    value={calcUtme}
                    onChange={(e) => setCalcUtme(Number(e.target.value))}
                    className="field mt-2"
                  />
                </label>
                <label className="block text-xs font-semibold">
                  Post-UTME Score (0–100%)
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={calcPost}
                    onChange={(e) => setCalcPost(Number(e.target.value))}
                    className="field mt-2"
                  />
                </label>
                <div className="rounded-lg border border-primary/30 bg-signal-soft p-4">
                  <p className="text-[11px] font-bold uppercase text-primary">Estimated Aggregate</p>
                  <p className="mt-1 text-2xl font-extrabold text-foreground">{agg.total} / 100</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    UTME {agg.utmePart} · O&apos;Level {agg.oLevelPart} · Post-UTME {agg.postPart}
                  </p>
                </div>
              </div>
              <div className="mt-4">
                <p className="text-xs font-semibold">5 O&apos;Level Subjects</p>
                <div className="mt-2 grid grid-cols-5 gap-2">
                  {calcGrades.map((g, idx) => (
                    <select
                      key={idx}
                      aria-label={`O-Level subject ${idx + 1}`}
                      className="field"
                      value={g}
                      onChange={(e) =>
                        setCalcGrades((prev) => prev.map((x, i) => (i === idx ? (e.target.value as OLevelGrade) : x)))
                      }
                    >
                      {GRADE_LIST.map((gradeOpt) => (
                        <option key={gradeOpt} value={gradeOpt}>
                          {gradeOpt}
                        </option>
                      ))}
                    </select>
                  ))}
                </div>
              </div>
            </section>

            {/* Leaderboard */}
            <Leaderboard course="JAMB UTME" />

            {/* Recent Mocks */}
            {history.length > 0 && (
              <section className="rounded-xl border border-border bg-card p-6">
                <h2 className="text-lg font-bold">Recent CBT Mock Scores</h2>
                <div className="mt-4 space-y-2">
                  {history.map((h) => (
                    <div
                      key={h.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border px-4 py-3 text-xs"
                    >
                      <div>
                        <span className="font-semibold">{h.course}</span>
                        <span className="ml-2 text-muted-foreground">· {h.date}</span>
                      </div>
                      <span className="font-bold text-primary">
                        {h.totalScore} / {h.maxScore}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* PRACTICE TAB */}
        {tab === 'practice' && (
          <div className="space-y-6">
            <section className="rounded-xl border border-border bg-secondary/30 p-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block text-xs font-semibold">
                  Subject
                  <select
                    className="field mt-2"
                    value={practiceSubject}
                    onChange={(e) => {
                      setPracticeSubject(e.target.value);
                      setPracticeTopic('');
                    }}
                  >
                    {JAMB_SUBJECTS.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs font-semibold">
                  Syllabus Topic (optional)
                  <select className="field mt-2" value={practiceTopic} onChange={(e) => setPracticeTopic(e.target.value)}>
                    <option value="">All topics</option>
                    {practiceTopics.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs font-semibold">
                  Exam Year
                  <select
                    className="field mt-2"
                    value={selectedYear ?? ''}
                    onChange={(e) => setSelectedYear(e.target.value ? Number(e.target.value) : null)}
                  >
                    <option value="">All years (2018–2024)</option>
                    {JAMB_YEARS.map((y) => (
                      <option key={y} value={y}>
                        JAMB UTME {y}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3 text-xs">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-border bg-background px-3 py-2 font-medium hover:bg-secondary/50">
                  <FileUp className="size-4 text-primary" />
                  <span>{notesName ? `PDF: ${notesName}` : 'Upload Past Questions PDF (optional)'}</span>
                  <input
                    type="file"
                    accept="application/pdf"
                    className="sr-only"
                    onChange={(e) => void handlePdfUpload(e.target.files?.[0])}
                  />
                </label>
                {notesName && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setNotes('');
                      setNotesName('');
                    }}
                  >
                    Clear PDF
                  </Button>
                )}
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <Button onClick={() => startStarter('practice', practiceSubject, practiceTopic)}>
                  <Play className="size-4" />
                  Practice Past Questions Bank
                </Button>
                <Button variant="outline" disabled={busyAi} onClick={() => void startAloc('practice')}>
                  <BookOpen className="size-4" />
                  Real Past Questions (API + Fallback)
                </Button>
                <Button variant="outline" disabled={busyAi} onClick={() => startAi('practice')}>
                  <Sparkles className="size-4" />
                  {busyAi ? 'Generating AI Questions…' : notesName ? 'Generate from Uploaded PDF' : 'Generate Fresh AI Questions'}
                </Button>
                {qs && sessionMode === 'practice' && (
                  <Button variant="ghost" onClick={() => void saveCurrentAsOfflinePack()}>
                    <Download className="size-4" />
                    Save Offline Pack
                  </Button>
                )}
                {!user && (
                  <Link to="/auth" className="self-center text-xs font-semibold text-primary underline">
                    Sign in to unlock AI & PDF generation
                  </Link>
                )}
              </div>

              <div className="mt-5 rounded-lg border border-border bg-background p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-primary uppercase">Prescribed JAMB Novel · Use of English</p>
                    <p className="mt-1 text-sm font-bold text-foreground">
                      {JAMB_NOVEL.title} — by {JAMB_NOVEL.author}
                    </p>
                    <p className="mt-1 text-muted-foreground">{JAMB_NOVEL.summary}</p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setPracticeSubject('Use of English');
                      setPracticeTopic('The Lekki Headmaster (JAMB Novel)');
                      startStarter('practice', 'Use of English', 'The Lekki Headmaster (JAMB Novel)');
                    }}
                  >
                    Drill Novel Questions
                  </Button>
                </div>
              </div>
            </section>

            {qs && sessionMode === 'practice' && activeQuestion && (
              <QuestionRunner
                questions={qs}
                current={current}
                setCurrent={setCurrent}
                picks={picks}
                flagged={flagged}
                setFlagged={setFlagged}
                revealed={revealed}
                onPick={pickOption}
                isMock={false}
                onRestart={() => setQs(null)}
              />
            )}
          </div>
        )}

        {/* CBT MOCK EXAM TAB */}
        {tab === 'mock' && (
          <div className="space-y-6">
            {(!qs || sessionMode !== 'mock') && (
              <section className="rounded-xl border border-border bg-secondary/30 p-6">
                <h2 className="text-xl font-bold">JAMB CBT Mock Simulator</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Sit a timed 4-subject CBT mock exam using your selected subjects:{' '}
                  <span className="font-semibold text-foreground">{subjects.join(' · ')}</span>.
                </p>
                <div className="mt-4 max-w-xs">
                  <label className="block text-xs font-semibold">
                    Exam Year Filter
                    <select
                      className="field mt-2"
                      value={selectedYear ?? ''}
                      onChange={(e) => setSelectedYear(e.target.value ? Number(e.target.value) : null)}
                    >
                      <option value="">All years (2018–2024)</option>
                      {JAMB_YEARS.map((y) => (
                        <option key={y} value={y}>
                          JAMB UTME {y}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Button disabled={subjects.length !== 4} onClick={() => startStarter('mock')}>
                    <Clock className="size-4" />
                    Quick CBT Mock (Past Questions)
                  </Button>
                  <Button variant="outline" disabled={subjects.length !== 4 || busyAi} onClick={() => void startAloc('mock')}>
                    <BookOpen className="size-4" />
                    Real Past Questions Mock (API + Fallback)
                  </Button>
                  <Button variant="outline" disabled={subjects.length !== 4 || busyAi} onClick={() => startAi('mock', false)}>
                    <Sparkles className="size-4" />
                    {busyAi ? 'Generating Mock…' : 'AI 40Q Mock (40 min)'}
                  </Button>
                  <Button variant="secondary" disabled={subjects.length !== 4 || busyAi} onClick={() => startAi('mock', true)}>
                    <Clock className="size-4" />
                    {busyAi ? 'Preparing 180Q Exam…' : 'Full 180Q Official UTME (120 min)'}
                  </Button>
                </div>
                <p className="mt-3 text-[11px] text-muted-foreground">
                  CBT Keyboard shortcuts: <strong>A / B / C / D</strong> to answer, <strong>N</strong> (or →) Next, <strong>P</strong> (or ←) Previous, <strong>F</strong> Flag.
                </p>
              </section>
            )}

            {qs && sessionMode === 'mock' && !submitted && activeQuestion && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    {subjects.map((subj) => {
                      const firstIdx = qs.findIndex((q) => q.subject === subj);
                      if (firstIdx < 0) return null;
                      const active = activeQuestion.subject === subj;
                      return (
                        <Button
                          key={subj}
                          type="button"
                          size="sm"
                          variant={active ? 'default' : 'outline'}
                          onClick={() => setCurrent(firstIdx)}
                        >
                          {subj}
                        </Button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-3">
                    <Button type="button" size="sm" variant="outline" onClick={() => setShowCalc((v) => !v)}>
                      <Calculator className="size-4" />
                      Calculator
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => void saveCurrentAsOfflinePack()}>
                      <Download className="size-4" />
                      Save Offline
                    </Button>
                    <span className="flex items-center gap-1.5 rounded-md bg-signal-soft px-3 py-1.5 text-sm font-bold text-primary tabular-nums">
                      <Clock className="size-4" />
                      {formatTimer(secondsLeft)}
                    </span>
                    <Button type="button" size="sm" onClick={finishMock}>
                      Submit Exam
                    </Button>
                  </div>
                </div>

                {showCalc && (
                  <div className="rounded-lg border border-border bg-card p-4">
                    <div className="flex gap-2">
                      <input
                        className="field"
                        value={calcExpr}
                        onChange={(e) => setCalcExpr(e.target.value)}
                        placeholder="e.g. (25 * 4) / 2"
                        aria-label="CBT Calculator expression"
                      />
                      <Button type="button" size="sm" onClick={evaluateCalc}>
                        =
                      </Button>
                      <Button type="button" size="sm" variant="outline" onClick={() => setCalcExpr('')}>
                        Clear
                      </Button>
                    </div>
                  </div>
                )}

                <QuestionRunner
                  questions={qs}
                  current={current}
                  setCurrent={setCurrent}
                  picks={picks}
                  flagged={flagged}
                  setFlagged={setFlagged}
                  revealed={revealed}
                  onPick={pickOption}
                  isMock
                  onRestart={() => setQs(null)}
                />
              </div>
            )}

            {qs && sessionMode === 'mock' && submitted && mockResult && (
              <div className="space-y-6">
                <section className="rounded-xl border border-primary/40 bg-signal-soft p-6">
                  <p className="text-xs font-bold uppercase text-primary">CBT MOCK RESULT</p>
                  <h2 className="mt-2 text-3xl font-extrabold">
                    {mockResult.totalScore} / {mockResult.maxScore}{' '}
                    <span className="text-base font-medium text-muted-foreground">({mockResult.percent}%)</span>
                  </h2>
                  <p className="mt-2 text-sm text-foreground">{jambCoachFeedback(mockResult.totalScore, target.targetUtme)}</p>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {mockResult.bySubject.map((s) => (
                      <div key={s.subject} className="rounded-lg border border-border bg-background p-4">
                        <p className="text-xs font-semibold text-muted-foreground">{s.subject}</p>
                        <p className="mt-1 text-xl font-bold">{s.score} / 100</p>
                        <p className="text-[11px] text-muted-foreground">
                          {s.correct} of {s.total} correct
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <Button onClick={() => startStarter('mock')}>
                      <RotateCcw className="size-4" />
                      Retake CBT Mock
                    </Button>
                    <ScoreShare
                      course={`JAMB UTME (${mockResult.totalScore}/${mockResult.maxScore})`}
                      percent={mockResult.percent}
                      letter={gradeInfo(mockResult.percent).letter}
                    />
                    <Button variant="outline" onClick={() => setQs(null)}>
                      Back to Mock Setup
                    </Button>
                  </div>
                </section>

                {(() => {
                  const stats = topicBreakdown(
                    qs.map((q) => ({
                      q: q.q,
                      options: q.options,
                      answer: q.answer,
                      explanation: q.explanation,
                      source: q.examDate || q.subject,
                      topic: `${q.subject}: ${q.topic}`,
                    })),
                    picks,
                  );
                  const weak = weakTopics([stats]);
                  const lowestSubj = [...mockResult.bySubject].sort((a, b) => a.score - b.score)[0];
                  return (
                    <section className="rounded-xl border border-border bg-card p-6">
                      <h3 className="text-base font-bold">Weak-Topic Coach</h3>
                      {weak.length > 0 ? (
                        <div className="mt-3 space-y-2 text-xs">
                          <p className="text-muted-foreground">Topics below 50% in this mock — focus here next:</p>
                          <div className="flex flex-wrap gap-2">
                            {weak.slice(0, 5).map((w) => (
                              <span key={w.topic} className="rounded-md border border-destructive/40 bg-destructive/10 px-2.5 py-1 font-semibold">
                                {w.topic} ({w.percent}%)
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <p className="mt-2 text-xs text-muted-foreground">Great accuracy across all attempted topics!</p>
                      )}
                      {lowestSubj && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="mt-4"
                          onClick={() => {
                            setPracticeSubject(lowestSubj.subject);
                            setPracticeTopic('');
                            startStarter('practice', lowestSubj.subject, '');
                          }}
                        >
                          Drill weakest subject: {lowestSubj.subject} ({lowestSubj.score}/100)
                        </Button>
                      )}
                    </section>
                  );
                })()}

                <Leaderboard course="JAMB UTME" />

                <section className="space-y-3">
                  <h3 className="text-lg font-bold">Full Corrections ({qs.length} questions)</h3>
                  {qs.map((q, i) => {
                    const userPick = picks[i];
                    const ok = userPick === q.answer;
                    return (
                      <div key={q.id} className="rounded-lg border border-border bg-card p-4 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase text-primary">
                            Q{i + 1} · {q.subject} · {q.topic}
                            {q.examDate ? ` · ${q.examDate}` : ''}
                          </span>
                          {ok ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-success">
                              <CheckCircle2 className="size-4" /> Correct
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-destructive">
                              <XCircle className="size-4" /> Missed
                            </span>
                          )}
                        </div>
                        <p className="mt-2 font-medium">{q.q}</p>
                        <p className="mt-2 text-xs text-muted-foreground">
                          Your answer:{' '}
                          <span className="font-semibold text-foreground">{userPick !== null ? q.options[userPick] : 'Skipped'}</span> ·
                          Correct: <span className="font-semibold text-success">{q.options[q.answer]}</span>
                        </p>
                        <p className="mt-2 rounded bg-secondary/50 p-2.5 text-xs leading-relaxed text-muted-foreground">
                          {q.explanation}
                        </p>
                      </div>
                    );
                  })}
                </section>
              </div>
            )}
          </div>
        )}

        {/* SYLLABUS TAB */}
        {tab === 'syllabus' && (
          <div className="space-y-6">
            {JAMB_SUBJECTS.filter((s) => subjects.includes(s.name)).map((subj) => (
              <section key={subj.id} className="rounded-xl border border-border bg-card p-6">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-bold">{subj.name} Syllabus</h2>
                  <span className="text-xs text-muted-foreground">
                    {subj.topics.filter((t) => revised[`${subj.name}::${t}`]).length} / {subj.topics.length} revised
                  </span>
                </div>
                <div className="mt-4 space-y-2">
                  {subj.topics.map((topic) => {
                    const checked = !!revised[`${subj.name}::${topic}`];
                    return (
                      <div
                        key={topic}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border px-4 py-2.5 text-xs"
                      >
                        <label className="flex cursor-pointer items-center gap-2.5 font-medium">
                          <input type="checkbox" checked={checked} onChange={() => toggleRevised(subj.name, topic)} />
                          <span className={checked ? 'line-through text-muted-foreground' : ''}>{topic}</span>
                        </label>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setPracticeSubject(subj.name);
                            setPracticeTopic(topic);
                            startStarter('practice', subj.name, topic);
                          }}
                        >
                          Practice
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </Shell>
  );
}

function QuestionRunner({
  questions,
  current,
  setCurrent,
  picks,
  flagged,
  setFlagged,
  revealed,
  onPick,
  isMock,
  onRestart,
}: {
  questions: JambQuestion[];
  current: number;
  setCurrent: (n: number) => void;
  picks: (number | null)[];
  flagged: boolean[];
  setFlagged: React.Dispatch<React.SetStateAction<boolean[]>>;
  revealed: boolean[];
  onPick: (qIdx: number, optIdx: number) => void;
  isMock: boolean;
  onRestart: () => void;
}) {
  const q = questions[current]!;
  const picked = picks[current] ?? null;
  const showFeedback = !isMock && revealed[current];

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(220px,1fr)]">
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-bold uppercase text-primary">
            Question {current + 1} of {questions.length} · {q.subject}
          </span>
          <div className="flex items-center gap-2">
            {q.examDate && (
              <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-semibold text-foreground">
                <Calendar className="size-3 text-primary" />
                {q.examDate}
              </span>
            )}
            <Button
              type="button"
              size="sm"
              variant={flagged[current] ? 'secondary' : 'ghost'}
              onClick={() => setFlagged((f) => f.map((v, i) => (i === current ? !v : v)))}
            >
              <Flag className="size-3.5" />
              {flagged[current] ? 'Flagged' : 'Flag'}
            </Button>
          </div>
        </div>
        <p className="mt-1 text-[11px] text-muted-foreground">Topic: {q.topic}</p>
        <p className="mt-4 text-base font-medium leading-relaxed">{q.q}</p>

        <div className="mt-5 space-y-2.5">
          {q.options.map((opt, optIdx) => {
            const selected = picked === optIdx;
            const isCorrect = q.answer === optIdx;
            let style = 'border-border bg-background hover:bg-secondary/50';
            if (showFeedback) {
              if (isCorrect) style = 'border-success bg-success/10 text-foreground';
              else if (selected) style = 'border-destructive bg-destructive/10 text-foreground';
            } else if (selected) {
              style = 'border-primary bg-signal-soft text-foreground';
            }
            return (
              <button
                key={optIdx}
                type="button"
                onClick={() => onPick(current, optIdx)}
                className={`flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors ${style}`}
              >
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-current text-xs font-bold">
                  {String.fromCharCode(65 + optIdx)}
                </span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>

        {showFeedback && (
          <div className="mt-5 rounded-lg border border-border bg-secondary/50 p-4 text-xs leading-relaxed">
            <p className="font-bold text-foreground">
              {picked === q.answer ? 'Correct!' : `Correct answer: ${String.fromCharCode(65 + q.answer)}`}
            </p>
            <p className="mt-1 text-muted-foreground">{q.explanation}</p>
          </div>
        )}

        <div className="mt-6 flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={current === 0}
            onClick={() => setCurrent(current - 1)}
          >
            Previous
          </Button>
          <div className="flex gap-2">
            {!isMock && (
              <Button type="button" variant="ghost" size="sm" onClick={onRestart}>
                Exit Drill
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              disabled={current >= questions.length - 1}
              onClick={() => setCurrent(current + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </div>

      {/* Question palette */}
      <aside className="rounded-xl border border-border bg-card p-5">
        <p className="text-xs font-bold uppercase text-muted-foreground">Question Palette</p>
        <div className="mt-3 grid grid-cols-5 gap-2">
          {questions.map((_, i) => {
            const isCur = i === current;
            const isDone = picks[i] !== null;
            const isFlag = flagged[i];
            return (
              <button
                key={i}
                type="button"
                onClick={() => setCurrent(i)}
                className={`h-8 rounded border text-xs font-semibold ${
                  isCur
                    ? 'border-primary bg-primary text-primary-foreground'
                    : isFlag
                      ? 'border-amber-500 bg-amber-500/15 text-foreground'
                      : isDone
                        ? 'border-success/60 bg-success/15 text-foreground'
                        : 'border-border bg-background text-muted-foreground'
                }`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
