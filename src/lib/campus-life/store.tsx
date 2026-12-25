import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useStudent } from '@/components/campus/AuthProvider';
import { supabase } from '@/integrations/supabase/client';
import {
  BACKPACK_CATALOG,
  CAMPUS_CONTACTS,
  CAMPUS_DILEMMAS,
  CAMPUS_GEAR,
  CAMPUS_HUSTLES,
  CAMPUS_LANDMARKS,
  GOVERNANCE_DESKS,
  HOUSING_TIERS,
  SIMULATOR_ACTIONS,
  WALK_ERRANDS,
  getDegreeClass,
  type CampusChoice,
  type CampusDilemma,
  type WalkErrand,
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
  onboarded: boolean;
  campus: CampusChoice;
  level: 100 | 200 | 300 | 400;
  graduated: boolean;
  week: number;
  cgpa: number;
  energy: number;
  health: number;
  coins: number;
  bankSavings: number;
  bankLoan: number;
  clout: number;
  housingId: string;
  ownedGear: string[];
  unlockedBadges: string[];
  relationships: Record<string, number>;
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
  activeErrand: WalkErrand | null;
}

const DEFAULT_STATE: PersistedLifeState = {
  onboarded: false,
  campus: 'OAU · Ile-Ife',
  level: 100,
  graduated: false,
  week: 1,
  cgpa: 3.5,
  energy: 80,
  health: 88,
  coins: 500,
  bankSavings: 0,
  bankLoan: 0,
  clout: 50,
  housingId: 'hall-8-man',
  ownedGear: [],
  unlockedBadges: [],
  relationships: {
    'segun-roomie': 1,
    'amaka-tdb': 1,
    'bola-acj': 1,
    'mama-buka': 1,
  },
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
      text: 'Arrived on campus for 100L Week 1. Course registration & hall clearance underway!',
    },
  ],
  sugVote: null,
  activeDeskId: 'undergraduate',
  best2048: 0,
  penaltyWins: 0,
  quizCorrect: 0,
  activeDilemma: null,
  activeErrand: null,
};

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

function pickRandomDilemma(excludeId?: string): CampusDilemma {
  const pool = CAMPUS_DILEMMAS.filter((d) => d.id !== excludeId);
  return pool[Math.floor(Math.random() * pool.length)] ?? CAMPUS_DILEMMAS[0];
}

function computeBadges(s: PersistedLifeState): string[] {
  const badges = new Set(s.unlockedBadges);
  if (s.cgpa >= 4.5) badges.add('first-class');
  if (s.penaltyWins >= 1) badges.add('deans-cup-champ');
  if (s.clout >= 300 || s.activeDeskId !== 'undergraduate') badges.add('sug-leader');
  if (s.coins + s.bankSavings >= 2500) badges.add('campus-baller');
  if (Object.values(s.relationships).some((lvl) => lvl >= 3)) badges.add('squad-captain');
  if (s.graduated) badges.add('great-ife-grad');
  return Array.from(badges);
}

export type CloudSyncStatus = 'local' | 'syncing' | 'synced';

interface CampusLifeContextValue extends PersistedLifeState {
  syncStatus: CloudSyncStatus;
  isSignedIn: boolean;
  anthemPlaying: boolean;
  anthemTime: number;
  anthemDuration: number;
  completeOnboarding: (opts: {
    avatar: StudentAvatar;
    origin: 'scholar' | 'hustler' | 'unionist';
  }) => void;
  toggleAnthem: () => void;
  seekAnthem: (time: number) => void;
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
  upgradeHousing: (housingId: string) => { ok: boolean; message: string };
  buyGear: (gearId: string) => { ok: boolean; message: string };
  hangoutWithContact: (contactId: string) => { ok: boolean; message: string };
  visitHealthCentre: () => { ok: boolean; message: string };
  depositSavings: (amount: number) => { ok: boolean; message: string };
  withdrawSavings: (amount: number) => { ok: boolean; message: string };
  takeSapaLoan: () => { ok: boolean; message: string };
  repayLoan: () => { ok: boolean; message: string };
  acceptRandomErrand: () => { ok: boolean; message: string };
  takeKoropeTo: (landmarkId: string) => { ok: boolean; message: string };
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

  // Persistent Great Ife Anthem audio state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [anthemPlaying, setAnthemPlaying] = useState(false);
  const [anthemTime, setAnthemTime] = useState(0);
  const [anthemDuration, setAnthemDuration] = useState(0);

  function toggleAnthem() {
    const audio = audioRef.current;
    if (!audio) return;
    if (anthemPlaying) {
      audio.pause();
      setAnthemPlaying(false);
    } else {
      void audio.play();
      setAnthemPlaying(true);
    }
  }

  function seekAnthem(time: number) {
    setAnthemTime(time);
    if (audioRef.current) audioRef.current.currentTime = time;
  }

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedLifeState>;
        setState((prev) => ({
          ...prev,
          ...parsed,
          onboarded:
            parsed.onboarded ?? ((parsed.week ?? 1) > 1 || (parsed.level ?? 100) > 100),
          avatar: { ...prev.avatar, ...(parsed.avatar ?? {}) },
          playerPos: { ...prev.playerPos, ...(parsed.playerPos ?? {}) },
          relationships: { ...prev.relationships, ...(parsed.relationships ?? {}) },
        }));
      }
    } catch {
      // Ignore malformed localStorage
    }
    setHydrated(true);
  }, []);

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
        relationships: { ...prev.relationships, ...(remote.relationships ?? {}) },
      }));
    }
    setSyncStatus('synced');
  }, [user, hydrated]);

  // Evaluate badges & persist
  useEffect(() => {
    if (!hydrated) return;
    const nextBadges = computeBadges(state);
    if (nextBadges.length !== state.unlockedBadges.length) {
      setState((prev) => ({ ...prev, unlockedBadges: computeBadges(prev) }));
      return;
    }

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
      return { ok: false, message: 'Sapa alert! Not enough Campus Coins (₦PC).' };
    }
    if (action.energyDelta < 0 && state.energy < Math.abs(action.energyDelta)) {
      return { ok: false, message: 'Energy too low — eat at Buka or use a backpack snack!' };
    }
    if (state.health < 20 && action.energyDelta < 0) {
      return { ok: false, message: 'Health critical! Visit the Campus Health Centre first.' };
    }

    const healthDelta = actionId === 'tdb-night' ? -6 : actionId === 'daily-reset' ? 6 : 0;

    setState((prev) => ({
      ...prev,
      cgpa: Number(clamp(prev.cgpa + action.cgpaDelta, 0.5, 5.0).toFixed(2)),
      energy: clamp(prev.energy + action.energyDelta, 0, 100),
      health: clamp(prev.health + healthDelta, 0, 100),
      coins: Math.max(0, prev.coins + action.coinsDelta),
      clout: Math.max(0, prev.clout + action.cloutDelta),
      feed: pushLog(prev, action.logText),
    }));

    return { ok: true, message: action.logText };
  }

  function advanceWeek(): { ok: boolean; message: string } {
    if (state.graduated) {
      return { ok: false, message: 'You have already graduated! Reset to start a new 100L run.' };
    }
    if (state.week >= 12 && state.level === 400 && state.bankLoan > 0) {
      return {
        ok: false,
        message: `Clear your ₦PC ${state.bankLoan} student loan before 400L Convocation!`,
      };
    }

    const housing =
      HOUSING_TIERS.find((h) => h.id === state.housingId) ?? HOUSING_TIERS[0];
    const gearCgpa = state.ownedGear.reduce((sum, gid) => {
      const g = CAMPUS_GEAR.find((item) => item.id === gid);
      return sum + (g?.cgpaBonus ?? 0);
    }, 0);
    const gearClout = state.ownedGear.reduce((sum, gid) => {
      const g = CAMPUS_GEAR.find((item) => item.id === gid);
      return sum + (g?.cloutBonus ?? 0);
    }, 0);

    const amakaLvl = state.relationships['amaka-tdb'] ?? 1;
    const bolaLvl = state.relationships['bola-acj'] ?? 1;
    const segunLvl = state.relationships['segun-roomie'] ?? 1;
    const mamaLvl = state.relationships['mama-buka'] ?? 1;

    const squadCgpa = amakaLvl >= 3 ? 0.04 : 0;
    const squadClout = bolaLvl >= 3 ? 6 : 0;
    const squadEnergy = segunLvl >= 3 ? 5 : 0;
    const squadHealth = mamaLvl >= 3 ? 8 : 0;

    const netAllowance = 450 - housing.weeklyRent;
    const nextSavings = Math.round(state.bankSavings * 1.05);
    const nextLoan = Math.round(state.bankLoan * 1.08);
    const dilemma = pickRandomDilemma(state.activeDilemma?.id);

    if (state.week >= 12) {
      if (state.level < 400) {
        const nextLevel = (state.level + 100) as 200 | 300 | 400;
        setState((prev) => ({
          ...prev,
          level: nextLevel,
          week: 1,
          energy: clamp(prev.energy + 25 + housing.energyBonus + squadEnergy, 0, 100),
          health: clamp(prev.health + 15 + housing.healthBonus + squadHealth, 0, 100),
          coins: Math.max(0, prev.coins + 600 + netAllowance),
          bankSavings: nextSavings,
          bankLoan: nextLoan,
          cgpa: Number(clamp(prev.cgpa + gearCgpa + squadCgpa, 0.5, 5.0).toFixed(2)),
          clout: prev.clout + gearClout + squadClout + 15,
          activeDilemma: dilemma,
          feed: pushLog(
            prev,
            `Promoted to ${nextLevel} Level! (+₦PC 600 session bonus, +15 Clout)`,
          ),
        }));
        return { ok: true, message: `Promoted to ${nextLevel} Level! Week 1 begins.` };
      }

      const degree = getDegreeClass(state.cgpa);
      setState((prev) => ({
        ...prev,
        graduated: true,
        clout: prev.clout + 100,
        feed: pushLog(
          prev,
          `Convocation at Oduduwa Hall! Graduated with ${degree} (${prev.cgpa.toFixed(2)} CGPA)!`,
        ),
      }));
      return { ok: true, message: `Convocation! Graduated with ${degree}!` };
    }

    const nextWeek = state.week + 1;
    setState((prev) => ({
      ...prev,
      week: nextWeek,
      energy: clamp(prev.energy + 12 + housing.energyBonus + squadEnergy, 0, 100),
      health: clamp(prev.health + housing.healthBonus + squadHealth - 3, 0, 100),
      coins: Math.max(0, prev.coins + netAllowance),
      bankSavings: nextSavings,
      bankLoan: nextLoan,
      cgpa: Number(clamp(prev.cgpa + gearCgpa + squadCgpa, 0.5, 5.0).toFixed(2)),
      clout: prev.clout + gearClout + squadClout,
      activeDilemma: dilemma,
      feed: pushLog(
        prev,
        `Week ${nextWeek} (${prev.level}L): Net allowance ${netAllowance >= 0 ? `+₦PC ${netAllowance}` : `-₦PC ${Math.abs(netAllowance)}`} after ${housing.name} rent.`,
      ),
    }));
    return { ok: true, message: `${state.level}L Week ${nextWeek} · New campus moment!` };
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

  function upgradeHousing(housingId: string): { ok: boolean; message: string } {
    const target = HOUSING_TIERS.find((h) => h.id === housingId);
    if (!target) return { ok: false, message: 'Housing option not found.' };
    if (state.housingId === target.id) {
      return { ok: false, message: `Already living in ${target.name}.` };
    }
    if (state.coins < target.unlockCost) {
      return { ok: false, message: `Need ₦PC ${target.unlockCost} move-in fee.` };
    }

    setState((prev) => ({
      ...prev,
      housingId: target.id,
      coins: prev.coins - target.unlockCost,
      clout: prev.clout + 10,
      feed: pushLog(prev, `Moved into ${target.name} (${target.zone})!`),
    }));
    return { ok: true, message: `Moved into ${target.name}!` };
  }

  function buyGear(gearId: string): { ok: boolean; message: string } {
    const gear = CAMPUS_GEAR.find((g) => g.id === gearId);
    if (!gear) return { ok: false, message: 'Gear not found.' };
    if (state.ownedGear.includes(gear.id)) {
      return { ok: false, message: `Already own ${gear.name}.` };
    }
    if (state.coins < gear.price) {
      return { ok: false, message: `Need ₦PC ${gear.price} for ${gear.name}.` };
    }

    setState((prev) => ({
      ...prev,
      coins: prev.coins - gear.price,
      ownedGear: [...prev.ownedGear, gear.id],
      feed: pushLog(prev, `Bought ${gear.name} — ${gear.perk}.`),
    }));
    return { ok: true, message: `Purchased ${gear.name}!` };
  }

  function hangoutWithContact(contactId: string): { ok: boolean; message: string } {
    const contact = CAMPUS_CONTACTS.find((c) => c.id === contactId);
    if (!contact) return { ok: false, message: 'Contact not found.' };
    const current = state.relationships[contact.id] ?? 1;
    if (current >= 5) {
      return { ok: false, message: `${contact.name} is already at max friendship (5/5)!` };
    }
    if (state.coins < contact.hangoutCost) {
      return { ok: false, message: `Need ₦PC ${contact.hangoutCost} to link up.` };
    }

    const nextLvl = current + 1;
    setState((prev) => ({
      ...prev,
      coins: prev.coins - contact.hangoutCost,
      clout: prev.clout + 4,
      relationships: { ...prev.relationships, [contact.id]: nextLvl },
      feed: pushLog(prev, `Linked up with ${contact.name} (Level ${nextLvl}/5).`),
    }));
    return { ok: true, message: `${contact.name} friendship reached Level ${nextLvl}/5!` };
  }

  function visitHealthCentre(): { ok: boolean; message: string } {
    const cost = 350;
    if (state.coins < cost) {
      return { ok: false, message: `Need ₦PC ${cost} for Campus Health Centre checkup.` };
    }
    setState((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      health: clamp(prev.health + 35, 0, 100),
      energy: clamp(prev.energy + 20, 0, 100),
      feed: pushLog(prev, 'Visited OAU Health Centre (+35% Health, +20% Energy).'),
    }));
    return { ok: true, message: 'Recovered at OAU Health Centre! (+35% Health, +20% Energy)' };
  }

  function depositSavings(amount: number): { ok: boolean; message: string } {
    if (amount <= 0 || state.coins < amount) {
      return { ok: false, message: `Need ₦PC ${amount} in wallet to deposit.` };
    }
    setState((prev) => ({
      ...prev,
      coins: prev.coins - amount,
      bankSavings: prev.bankSavings + amount,
      feed: pushLog(prev, `Saved ₦PC ${amount} in Campus Vault (+5%/wk interest).`),
    }));
    return { ok: true, message: `Deposited ₦PC ${amount} into Campus Vault!` };
  }

  function withdrawSavings(amount: number): { ok: boolean; message: string } {
    if (amount <= 0 || state.bankSavings < amount) {
      return { ok: false, message: 'Not enough in Campus Vault.' };
    }
    setState((prev) => ({
      ...prev,
      bankSavings: prev.bankSavings - amount,
      coins: prev.coins + amount,
    }));
    return { ok: true, message: `Withdrew ₦PC ${amount} to wallet!` };
  }

  function takeSapaLoan(): { ok: boolean; message: string } {
    if (state.bankLoan > 0) {
      return { ok: false, message: `Repay your existing ₦PC ${state.bankLoan} loan first.` };
    }
    setState((prev) => ({
      ...prev,
      coins: prev.coins + 600,
      bankLoan: 600,
      feed: pushLog(prev, 'Took ₦PC 600 Sapa Rescue Loan (+8%/wk interest).'),
    }));
    return { ok: true, message: 'Received ₦PC 600 Sapa Rescue Loan!' };
  }

  function repayLoan(): { ok: boolean; message: string } {
    if (state.bankLoan <= 0) return { ok: false, message: 'No active loan.' };
    if (state.coins < state.bankLoan) {
      return { ok: false, message: `Need ₦PC ${state.bankLoan} to clear loan.` };
    }
    const paid = state.bankLoan;
    setState((prev) => ({
      ...prev,
      coins: prev.coins - paid,
      bankLoan: 0,
      clout: prev.clout + 5,
      feed: pushLog(prev, `Cleared ₦PC ${paid} Campus Loan (+5 Clout)!`),
    }));
    return { ok: true, message: `Loan cleared! (+5 Clout)` };
  }

  function acceptRandomErrand(): { ok: boolean; message: string } {
    if (state.activeErrand) {
      return {
        ok: false,
        message: `Already delivering for ${state.activeErrand.npcName} → ${state.activeErrand.targetLabel}!`,
      };
    }
    const errand = WALK_ERRANDS[Math.floor(Math.random() * WALK_ERRANDS.length)];
    setState((prev) => ({
      ...prev,
      activeErrand: errand,
      feed: pushLog(prev, `Accepted errand from ${errand.npcName} → ${errand.targetLabel}.`),
    }));
    return {
      ok: true,
      message: `${errand.npcName}: ${errand.prompt} (Go to ${errand.targetLabel})`,
    };
  }

  function takeKoropeTo(landmarkId: string): { ok: boolean; message: string } {
    const lm = CAMPUS_LANDMARKS.find((l) => l.id === landmarkId);
    if (!lm) return { ok: false, message: 'Stop not found.' };
    if (state.coins < 100) {
      return { ok: false, message: 'Need ₦PC 100 for korope shuttle fare!' };
    }
    setState((prev) => ({
      ...prev,
      coins: prev.coins - 100,
      playerPos: { x: lm.x, y: lm.y },
      feed: pushLog(prev, `Took a yellow korope to ${lm.shortName} (₦PC 100).`),
    }));
    return { ok: true, message: `Korope dropped you at ${lm.shortName} (-₦PC 100).` };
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

    if (state.activeErrand && state.activeErrand.targetLandmarkId === landmark.id) {
      const errand = state.activeErrand;
      setState((prev) => ({
        ...prev,
        playerPos: { x: landmark.x, y: landmark.y },
        coins: prev.coins + errand.rewardCoins,
        clout: prev.clout + errand.rewardClout,
        activeErrand: null,
        feed: pushLog(
          prev,
          `Delivered ${errand.npcName}'s errand to ${landmark.shortName}! (+₦PC ${errand.rewardCoins}, +${errand.rewardClout} Clout)`,
        ),
      }));
      return {
        ok: true,
        message: `Errand complete at ${landmark.shortName}! +₦PC ${errand.rewardCoins} & +${errand.rewardClout} Clout`,
      };
    }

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

  function completeOnboarding(opts: {
    avatar: StudentAvatar;
    origin: 'scholar' | 'hustler' | 'unionist';
  }) {
    const startStats =
      opts.origin === 'scholar'
        ? { cgpa: 3.75, coins: 400, clout: 35, label: 'Bookworm Scholar' }
        : opts.origin === 'hustler'
          ? { cgpa: 3.3, coins: 950, clout: 45, label: 'Campus Hustler' }
          : { cgpa: 3.4, coins: 500, clout: 85, label: 'Union Politician' };

    setState((prev) => ({
      ...prev,
      onboarded: true,
      avatar: opts.avatar,
      cgpa: startStats.cgpa,
      coins: startStats.coins,
      clout: startStats.clout,
      feed: [
        {
          id: `onboard-${Date.now()}`,
          week: 1,
          text: `${opts.avatar.name} matriculated into ${opts.avatar.department} (${opts.avatar.hall}) as a ${startStats.label}.`,
        },
        ...prev.feed.slice(0, 10),
      ],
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
        anthemPlaying,
        anthemTime,
        anthemDuration,
        completeOnboarding,
        toggleAnthem,
        seekAnthem,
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
        upgradeHousing,
        buyGear,
        hangoutWithContact,
        visitHealthCentre,
        depositSavings,
        withdrawSavings,
        takeSapaLoan,
        repayLoan,
        acceptRandomErrand,
        takeKoropeTo,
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
      <audio
        ref={audioRef}
        src="/audio/great-ife-anthem.mp4"
        preload="metadata"
        loop
        onLoadedMetadata={(e) => setAnthemDuration(e.currentTarget.duration)}
        onTimeUpdate={(e) => setAnthemTime(e.currentTarget.currentTime)}
      />
      {children}
    </CampusLifeContext.Provider>
  );
}

export function useCampusLife() {
  const ctx = useContext(CampusLifeContext);
  if (!ctx) throw new Error('useCampusLife must be used inside CampusLifeProvider');
  return ctx;
}
