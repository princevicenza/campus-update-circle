import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useStudent } from '@/components/campus/AuthProvider';
import { supabase } from '@/integrations/supabase/client';
import {
  BACKPACK_CATALOG,
  CAMPUS_DILEMMAS,
  CAMPUS_HUSTLES,
  CAMPUS_LANDMARKS,
  GOVERNANCE_DESKS,
  SIMULATOR_ACTIONS,
  type CampusChoice,
  type CampusDilemma,
} from './data';

const STORAGE_KEY = 'campulse_life_state_v1';

export interface StudentAvatar {
  name: string;
  department: string;
  hall: string;
  skinTone: string;
  outfit: 'Dept polo' | 'Ankara native' | 'Lab coat' | 'Union blazer';
  headwear: 'Low-cut' | 'Dreads' | 'Hijab' | 'Beret';
}

export interface FeedEntry {
  id: string;
  week: number;
  text: string;
}

interface PersistedLifeState {
  campus: CampusChoice;
  week: number;
  cgpa: number;
  energy: number;
  coins: number;
  clout: number;
  savedEventIds: string[];
  tdbUserRatings: Record<string, number>;
  backpack: string[];
  avatar: StudentAvatar;
  playerPos: { x: number; y: number };
  feed: FeedEntry[];
  sugVote: { candidateId: string; hall: string } | null;
  activeDeskId: string;
  best2048: number;
  penaltyWins: number;
  quizCorrect: number;
  activeDilemma: CampusDilemma | null;
}

const DEFAULT_STATE: PersistedLifeState = {
  campus: 'OAU · Ile-Ife',
  week: 1,
  cgpa: 3.5,
  energy: 80,
  coins: 500,
  clout: 50,
  savedEventIds: [],
  tdbUserRatings: {},
  backpack: ['Past Questions Pack', 'SUB Meat Pie'],
  avatar: {
    name: 'Great Ife Scholar',
    department: 'Computer Science',
    hall: 'Awolowo Hall',
    skinTone: '#8d5524',
    outfit: 'Dept polo',
    headwear: 'Low-cut',
  },
  playerPos: { x: 42, y: 48 },
  feed: [
    {
      id: 'init-1',
      week: 1,
      text: 'Arrived on campus for Week 1. Course registration & hall clearance underway!',
    },
  ],
  sugVote: null,
  activeDeskId: 'undergraduate',
  best2048: 0,
  penaltyWins: 0,
  quizCorrect: 0,
  activeDilemma: null,
};

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

function pickRandomDilemma(excludeId?: string): CampusDilemma {
  const pool = CAMPUS_DILEMMAS.filter((d) => d.id !== excludeId);
  return pool[Math.floor(Math.random() * pool.length)] ?? CAMPUS_DILEMMAS[0];
}

export type CloudSyncStatus = 'local' | 'syncing' | 'synced';

interface CampusLifeContextValue extends PersistedLifeState {
  syncStatus: CloudSyncStatus;
  isSignedIn: boolean;
  setCampus: (campus: CampusChoice) => void;
  toggleSaveEvent: (eventId: string) => void;
  rateTdbHub: (hubId: string, stars: number) => void;
  runSimulatorAction: (actionId: string) => { ok: boolean; message: string };
  advanceWeek: () => { ok: boolean; message: string };
  triggerDilemma: () => void;
  resolveDilemma: (choiceIndex: 0 | 1) => { ok: boolean; message: string };
  runHustle: (hustleId: string) => { ok: boolean; message: string };
  useBackpackItem: (index: number) => { ok: boolean; message: string };
  buyBackpackItem: (itemName: string) => { ok: boolean; message: string };
  movePlayer: (dx: number, dy: number) => void;
  visitLandmark: (landmarkId: string) => { ok: boolean; message: string };
  updateAvatar: (patch: Partial<StudentAvatar>) => void;
  castSugVote: (candidateId: string, hall: string) => void;
  claimDesk: (deskId: string) => { ok: boolean; message: string };
  recordQuizResult: (correct: boolean) => void;
  recordGameWin: (kind: '2048' | 'penalty' | 'tennis' | 'hostel', score?: number) => void;
  resetSemester: () => void;
}

const CampusLifeContext = createContext<CampusLifeContextValue | null>(null);

export function CampusLifeProvider({ children }: { children: ReactNode }) {
  const { user } = useStudent();
  const [state, setState] = useState<PersistedLifeState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('local');
  const cloudLoadedForUser = useRef<string | null>(null);

  // 1. Hydrate from localStorage on mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedLifeState>;
        setState((prev) => ({
          ...prev,
          ...parsed,
          avatar: { ...prev.avatar, ...(parsed.avatar ?? {}) },
          playerPos: { ...prev.playerPos, ...(parsed.playerPos ?? {}) },
        }));
      }
    } catch {
      // Ignore malformed localStorage
    }
    setHydrated(true);
  }, []);

  // 2. Hydrate from Supabase user_metadata when signed in
  useEffect(() => {
    if (!hydrated) return;
    if (!user) {
      cloudLoadedForUser.current = null;
      setSyncStatus('local');
      return;
    }
    if (cloudLoadedForUser.current === user.id) return;
    cloudLoadedForUser.current = user.id;

    const remote = user.user_metadata?.campus_life as Partial<PersistedLifeState> | undefined;
    if (remote && typeof remote.week === 'number') {
      setState((prev) => ({
        ...prev,
        ...remote,
        avatar: { ...prev.avatar, ...(remote.avatar ?? {}) },
        playerPos: { ...prev.playerPos, ...(remote.playerPos ?? {}) },
      }));
    }
    setSyncStatus('synced');
  }, [user, hydrated]);

  // 3. Persist to localStorage & debounced Supabase user_metadata sync
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }

    if (!user) return;
    setSyncStatus('syncing');
    const timer = window.setTimeout(async () => {
      try {
        await supabase.auth.updateUser({
          data: {
            campus_life: {
              ...state,
              feed: state.feed.slice(0, 10),
            },
          },
        });
        setSyncStatus('synced');
      } catch {
        setSyncStatus('local');
      }
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [state, hydrated, user]);

  function pushLog(prev: PersistedLifeState, text: string): FeedEntry[] {
    const entry: FeedEntry = { id: `${Date.now()}-${Math.random()}`, week: prev.week, text };
    return [entry, ...prev.feed].slice(0, 18);
  }

  function setCampus(campus: CampusChoice) {
    setState((prev) => ({ ...prev, campus }));
  }

  function toggleSaveEvent(eventId: string) {
    setState((prev) => {
      const exists = prev.savedEventIds.includes(eventId);
      const savedEventIds = exists
        ? prev.savedEventIds.filter((id) => id !== eventId)
        : [...prev.savedEventIds, eventId];
      return { ...prev, savedEventIds };
    });
  }

  function rateTdbHub(hubId: string, stars: number) {
    setState((prev) => ({
      ...prev,
      tdbUserRatings: { ...prev.tdbUserRatings, [hubId]: clamp(stars, 1, 5) },
      clout: prev.clout + (prev.tdbUserRatings[hubId] ? 0 : 2),
    }));
  }

  function runSimulatorAction(actionId: string): { ok: boolean; message: string } {
    const action = SIMULATOR_ACTIONS.find((a) => a.id === actionId);
    if (!action) return { ok: false, message: 'Unknown action.' };
    if (action.coinsDelta < 0 && state.coins + action.coinsDelta < 0) {
      return { ok: false, message: 'Not enough Campus Coins (₦PC).' };
    }
    if (action.energyDelta < 0 && state.energy < Math.abs(action.energyDelta)) {
      return { ok: false, message: 'Energy too low — eat at Buka or use a backpack snack!' };
    }

    setState((prev) => ({
      ...prev,
      cgpa: Number(clamp(prev.cgpa + action.cgpaDelta, 0.5, 5.0).toFixed(2)),
      energy: clamp(prev.energy + action.energyDelta, 0, 100),
      coins: Math.max(0, prev.coins + action.coinsDelta),
      clout: Math.max(0, prev.clout + action.cloutDelta),
      feed: pushLog(prev, action.logText),
    }));

    return { ok: true, message: action.logText };
  }

  function advanceWeek(): { ok: boolean; message: string } {
    if (state.week >= 12) {
      return { ok: false, message: 'Week 12 reached! Reset semester to start a fresh run.' };
    }
    const nextWeek = state.week + 1;
    const dilemma = pickRandomDilemma(state.activeDilemma?.id);
    setState((prev) => ({
      ...prev,
      week: nextWeek,
      energy: clamp(prev.energy + 15, 0, 100),
      coins: prev.coins + 400,
      activeDilemma: dilemma,
      feed: pushLog(prev, `Advanced to Week ${nextWeek}. Received ₦PC 400 weekly allowance.`),
    }));
    return { ok: true, message: `Welcome to Week ${nextWeek}! (+₦PC 400 & new campus moment)` };
  }

  function triggerDilemma() {
    setState((prev) => ({
      ...prev,
      activeDilemma: pickRandomDilemma(prev.activeDilemma?.id),
    }));
  }

  function resolveDilemma(choiceIndex: 0 | 1): { ok: boolean; message: string } {
    const dilemma = state.activeDilemma;
    if (!dilemma) return { ok: false, message: 'No active campus dilemma.' };
    const choice = dilemma.choices[choiceIndex];
    if (choice.coinsDelta < 0 && state.coins + choice.coinsDelta < 0) {
      return { ok: false, message: `Need ₦PC ${Math.abs(choice.coinsDelta)} for that option.` };
    }

    setState((prev) => ({
      ...prev,
      cgpa: Number(clamp(prev.cgpa + choice.cgpaDelta, 0.5, 5.0).toFixed(2)),
      energy: clamp(prev.energy + choice.energyDelta, 0, 100),
      coins: Math.max(0, prev.coins + choice.coinsDelta),
      clout: Math.max(0, prev.clout + choice.cloutDelta),
      activeDilemma: null,
      feed: pushLog(prev, choice.outcomeText),
    }));
    return { ok: true, message: choice.outcomeText };
  }

  function runHustle(hustleId: string): { ok: boolean; message: string } {
    const hustle = CAMPUS_HUSTLES.find((h) => h.id === hustleId);
    if (!hustle) return { ok: false, message: 'Hustle not found.' };
    if (state.cgpa < hustle.minCgpa) {
      return { ok: false, message: `Requires ${hustle.minCgpa.toFixed(1)} CGPA.` };
    }
    if (state.clout < hustle.minClout) {
      return { ok: false, message: `Requires ${hustle.minClout} Clout.` };
    }
    if (state.energy < hustle.energyCost) {
      return { ok: false, message: 'Energy too low! Grab food or rest first.' };
    }

    setState((prev) => ({
      ...prev,
      energy: clamp(prev.energy - hustle.energyCost, 0, 100),
      coins: prev.coins + hustle.coinsReward,
      clout: prev.clout + hustle.cloutReward,
      feed: pushLog(
        prev,
        `Completed "${hustle.title}" (+₦PC ${hustle.coinsReward}, +${hustle.cloutReward} Clout).`,
      ),
    }));
    return {
      ok: true,
      message: `Earned ₦PC ${hustle.coinsReward} & +${hustle.cloutReward} Clout!`,
    };
  }

  function useBackpackItem(index: number): { ok: boolean; message: string } {
    const itemName = state.backpack[index];
    if (!itemName) return { ok: false, message: 'Item not found.' };
    const spec = BACKPACK_CATALOG.find((b) => b.name === itemName);
    if (!spec) {
      return { ok: false, message: `${itemName} is a keepsake item.` };
    }
    if (spec.energyDelta < 0 && state.energy < Math.abs(spec.energyDelta)) {
      return { ok: false, message: 'Too tired to study this pack right now!' };
    }

    setState((prev) => ({
      ...prev,
      backpack: prev.backpack.filter((_, i) => i !== index),
      energy: clamp(prev.energy + spec.energyDelta, 0, 100),
      cgpa: Number(clamp(prev.cgpa + spec.cgpaDelta, 0.5, 5.0).toFixed(2)),
      clout: Math.max(0, prev.clout + spec.cloutDelta),
      feed: pushLog(prev, `Used ${spec.name} (${spec.effectLabel}).`),
    }));
    return { ok: true, message: `Used ${spec.name}: ${spec.effectLabel}` };
  }

  function buyBackpackItem(itemName: string): { ok: boolean; message: string } {
    const spec = BACKPACK_CATALOG.find((b) => b.name === itemName);
    if (!spec) return { ok: false, message: 'Item unavailable.' };
    if (state.coins < spec.price) {
      return { ok: false, message: `Need ₦PC ${spec.price} to buy ${spec.name}.` };
    }

    setState((prev) => ({
      ...prev,
      coins: prev.coins - spec.price,
      backpack: [...prev.backpack, spec.name],
      feed: pushLog(prev, `Bought ${spec.name} for ₦PC ${spec.price}.`),
    }));
    return { ok: true, message: `Added ${spec.name} to your backpack!` };
  }

  function movePlayer(dx: number, dy: number) {
    setState((prev) => ({
      ...prev,
      playerPos: {
        x: clamp(prev.playerPos.x + dx, 6, 94),
        y: clamp(prev.playerPos.y + dy, 8, 92),
      },
    }));
  }

  function visitLandmark(landmarkId: string): { ok: boolean; message: string } {
    const landmark = CAMPUS_LANDMARKS.find((l) => l.id === landmarkId);
    if (!landmark) return { ok: false, message: 'Landmark not found.' };

    const cost = landmark.coinCost ?? 0;
    if (cost > 0 && state.coins < cost) {
      return { ok: false, message: `Need ₦PC ${cost} at ${landmark.shortName}.` };
    }

    const energyDelta = landmark.energyDelta ?? 0;
    if (energyDelta < 0 && state.energy < Math.abs(energyDelta)) {
      return { ok: false, message: 'Energy too low for this activity! Grab food first.' };
    }

    setState((prev) => {
      const nextBackpack = landmark.itemReward
        ? [...prev.backpack, landmark.itemReward]
        : prev.backpack;
      const msg = `${landmark.shortName}: ${landmark.actionLabel ?? 'Explored landmark'}`;
      return {
        ...prev,
        playerPos: { x: landmark.x, y: landmark.y },
        coins: Math.max(0, prev.coins - cost),
        energy: clamp(prev.energy + energyDelta, 0, 100),
        clout: Math.max(0, prev.clout + (landmark.cloutDelta ?? 0)),
        backpack: nextBackpack,
        feed: pushLog(prev, msg),
      };
    });

    return {
      ok: true,
      message: landmark.itemReward
        ? `Picked up ${landmark.itemReward} at ${landmark.shortName}!`
        : `Visited ${landmark.shortName}.`,
    };
  }

  function updateAvatar(patch: Partial<StudentAvatar>) {
    setState((prev) => ({ ...prev, avatar: { ...prev.avatar, ...patch } }));
  }

  function castSugVote(candidateId: string, hall: string) {
    setState((prev) => ({
      ...prev,
      sugVote: { candidateId, hall },
      clout: prev.clout + (prev.sugVote ? 0 : 12),
      feed: pushLog(prev, `Cast SUG Presidential ballot from ${hall}.`),
    }));
  }

  function claimDesk(deskId: string): { ok: boolean; message: string } {
    const desk = GOVERNANCE_DESKS.find((d) => d.id === deskId);
    if (!desk) return { ok: false, message: 'Desk not found.' };
    if (state.clout < desk.cloutRequired) {
      return {
        ok: false,
        message: `Requires ${desk.cloutRequired} Clout (you have ${state.clout}).`,
      };
    }
    setState((prev) => ({
      ...prev,
      activeDeskId: desk.id,
      coins: prev.coins + 200,
      feed: pushLog(prev, `Assumed office as ${desk.title}!`),
    }));
    return { ok: true, message: `You now hold the ${desk.title} desk!` };
  }

  function recordQuizResult(correct: boolean) {
    setState((prev) => ({
      ...prev,
      cgpa: Number(clamp(prev.cgpa + (correct ? 0.06 : -0.02), 0.5, 5.0).toFixed(2)),
      clout: prev.clout + (correct ? 5 : 0),
      coins: prev.coins + (correct ? 150 : 0),
      quizCorrect: prev.quizCorrect + (correct ? 1 : 0),
      feed: pushLog(
        prev,
        correct
          ? 'Aced a Lecturer Flash Quiz! (+0.06 CGPA, +₦PC 150)'
          : 'Missed a Lecturer Flash Quiz question.',
      ),
    }));
  }

  function recordGameWin(kind: '2048' | 'penalty' | 'tennis' | 'hostel', score = 0) {
    setState((prev) => ({
      ...prev,
      coins: prev.coins + 200,
      clout: prev.clout + 6,
      best2048: kind === '2048' ? Math.max(prev.best2048, score) : prev.best2048,
      penaltyWins: kind === 'penalty' ? prev.penaltyWins + 1 : prev.penaltyWins,
      feed: pushLog(prev, `Won a campus ${kind} match! (+₦PC 200, +6 Clout)`),
    }));
  }

  function resetSemester() {
    setState(DEFAULT_STATE);
  }

  return (
    <CampusLifeContext.Provider
      value={{
        ...state,
        syncStatus,
        isSignedIn: Boolean(user),
        setCampus,
        toggleSaveEvent,
        rateTdbHub,
        runSimulatorAction,
        advanceWeek,
        triggerDilemma,
        resolveDilemma,
        runHustle,
        useBackpackItem,
        buyBackpackItem,
        movePlayer,
        visitLandmark,
        updateAvatar,
        castSugVote,
        claimDesk,
        recordQuizResult,
        recordGameWin,
        resetSemester,
      }}
    >
      {children}
    </CampusLifeContext.Provider>
  );
}

export function useCampusLife() {
  const ctx = useContext(CampusLifeContext);
  if (!ctx) throw new Error('useCampusLife must be used inside CampusLifeProvider');
  return ctx;
}
