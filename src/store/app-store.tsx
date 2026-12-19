import {
  createContext,
  useContext,
  useEffect,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import type { Subject } from "@/lib/grades";
import { starterSubjects } from "@/data/sample";
import { subjectsFor } from "@/data/levels";
import {
  awardXp as applyAwardXp,
  emptyGamificationState,
  extendProUntil,
  isProActive,
  recordReferralFriend,
  redeemXpForPro,
  type GamificationState,
  type XpKind,
} from "@/lib/gamification";

/** In-memory state shared by the tabs so it survives moving between them.
 * Nothing here is sent to a server: subjects, tasks, profile and questions
 * are lost when the app is closed or reloaded. The gamification slice (XP,
 * Pro days, referrals) is persisted on this device only, like the theme;
 * friend counts and the leaderboard become real when a backend syncs them.
 * When a backend is added, replace these useState calls with queries and mutations.
 */

export type { GamificationState, XpKind } from "@/lib/gamification";

export interface PlannerTask {
  id: string;
  title: string;
  subject: string;
  day: string;
  done: boolean;
}

export interface StudentProfile {
  name: string;
  levelId: string;
  streamId: StreamId | null;
  languageTrack: LanguageTrack;
}

export type LanguageTrack = "biof" | "arabic";

export type StreamId =
  | "stream-sciences-exp"
  | "stream-sciences-math"
  | "stream-letters"
  | "stream-economics"
  | "stream-tech"
  | "stream-maths"
  | "stream-physics"
  | "stream-svt"
  | "stream-economics-2"
  | "stream-letters-2"
  | "stream-tech-2"
  | "tc-scientific"
  | "tc-original"
  | "tc-humanities"
  | "tc-tech"
  | "b1-exp"
  | "b1-math"
  | "b1-economics"
  | "b1-letters"
  | "b1-tech-elec"
  | "b1-tech-mech"
  | "b2-pc"
  | "b2-svt"
  | "b2-agri"
  | "b2-math-a"
  | "b2-math-b"
  | "b2-economics"
  | "b2-accounting"
  | "b2-letters"
  | "b2-humanities"
  | null;

export type ThemeChoice = "light" | "dark" | "system";

type Setter<T> = Dispatch<SetStateAction<T>>;

interface AppStore {
  subjects: Subject[];
  setSubjects: Setter<Subject[]>;
  calculatedAverage: number | null;
  setCalculatedAverage: (average: number | null) => void;
  tasks: PlannerTask[];
  setTasks: Setter<PlannerTask[]>;
  profile: StudentProfile;
  setProfile: Setter<StudentProfile>;
  /** Questions typed in the assistant tab. No AI is connected, so there are no replies. */
  questions: string[];
  setQuestions: Setter<string[]>;
  theme: ThemeChoice;
  setTheme: (theme: ThemeChoice) => void;
  /** XP balance, Pro days and referral data (see lib/gamification). */
  gamification: GamificationState;
  /** True while earned/uploaded Pro days are still valid. */
  isPro: boolean;
  /** Credit XP for a completed activity; returns the XP amount credited. */
  awardXp: (kind: XpKind, label?: string) => number;
  /** Spend 1,000 XP for 3 Pro days. Returns true when the spend succeeded. */
  redeemPro: () => boolean;
  /** Count one invited friend who registered; grants 7 Pro days per 5 friends. */
  countReferralFriend: () => boolean;
  /** Add paid/activated Pro days (activation code, approved payment). */
  grantProDays: (days: number) => void;
  /** Set Pro expiry directly (one-time 24h provisional grant). */
  grantProUntil: (isoDate: string) => void;
}

const AppStoreContext = createContext<AppStore | null>(null);
const THEME_KEY = "mygrade-theme";
const PROFILE_KEY = "mygrade-profile";
const GRADES_KEY = "mygrade-grades";
const GAMIFICATION_KEY = "mygrade-gamification";

/** Stable-ish referral code from the student name/level, e.g. MG-YOUSSEF-A3F9. */
function referralCodeFor(name: string): string {
  const letters = name
    .normalize("NFKD")
    .replace(/[^A-Za-z]/g, "")
    .toUpperCase()
    .slice(0, 8);
  const suffix = Math.floor(Math.random() * 0x10000)
    .toString(16)
    .toUpperCase()
    .padStart(4, "0");
  return letters ? `MG-${letters}-${suffix}` : `MG-${suffix}`;
}

function readGamification(): GamificationState {
  try {
    const raw = window.localStorage.getItem(GAMIFICATION_KEY);
    if (!raw) return emptyGamificationState;
    const parsed = JSON.parse(raw) as Partial<GamificationState>;
    return {
      xp: Number.isFinite(parsed.xp) ? Number(parsed.xp) : 0,
      lifetimeXp: Number.isFinite(parsed.lifetimeXp) ? Number(parsed.lifetimeXp) : 0,
      events: Array.isArray(parsed.events) ? parsed.events : [],
      referralCode: typeof parsed.referralCode === "string" ? parsed.referralCode : "",
      referralFriends: Number.isFinite(parsed.referralFriends) ? Number(parsed.referralFriends) : 0,
      referralRewardsGranted: Number.isFinite(parsed.referralRewardsGranted)
        ? Number(parsed.referralRewardsGranted)
        : 0,
      proUntil: typeof parsed.proUntil === "string" ? parsed.proUntil : null,
    };
  } catch {
    return emptyGamificationState;
  }
}

function writeGamification(state: GamificationState): void {
  try {
    window.localStorage.setItem(GAMIFICATION_KEY, JSON.stringify(state));
  } catch {
    // localStorage unavailable/full: gamification stays in-memory only.
  }
}

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [subjects, setSubjects] = useState<Subject[]>(starterSubjects);
  const [calculatedAverage, setCalculatedAverage] = useState<number | null>(null);
  const [tasks, setTasks] = useState<PlannerTask[]>([]);
  const [profile, setProfile] = useState<StudentProfile>({
    name: "",
    levelId: "",
    streamId: null,
    languageTrack: "arabic",
  });
  const [questions, setQuestions] = useState<string[]>([]);
  const [gamification, setGamification] = useState<GamificationState>(emptyGamificationState);
  const [theme, setThemeState] = useState<ThemeChoice>("light");

  // Load theme from localStorage (device preference)
  useEffect(() => {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark" || saved === "system") setThemeState(saved);
  }, []);

  // Load profile from localStorage if available
  useEffect(() => {
    const saved = window.localStorage.getItem(PROFILE_KEY);
    const savedGrades = window.localStorage.getItem(GRADES_KEY);
    if (saved) {
      try {
        const profileData = JSON.parse(saved);
        setProfile({
          name: String(profileData.name ?? ""),
          levelId: String(profileData.levelId ?? ""),
          streamId: (profileData.streamId as StreamId | null) ?? null,
          languageTrack: profileData.languageTrack === "biof" ? "biof" : "arabic",
        });
      } catch {
        // Keep current state if parse fails
      }
    }
    if (savedGrades) {
      try {
        const gradesData = JSON.parse(savedGrades);
        setSubjects(gradesData);
      } catch {
        // Keep current state if parse fails
      }
    }
    setGamification(readGamification());
  }, []);

  // Persist gamification on this device (like the theme) and give the
  // student a stable referral code once they have a name.
  useEffect(() => {
    if (!gamification.referralCode && profile.name.trim()) {
      setGamification((prev) =>
        prev.referralCode ? prev : { ...prev, referralCode: referralCodeFor(profile.name) },
      );
      return;
    }
    writeGamification(gamification);
  }, [gamification, profile.name]);

  const isPro = isProActive(gamification);

  const awardXp = (kind: XpKind, label?: string): number => {
    let credited = 0;
    setGamification((prev) => {
      const next = applyAwardXp(prev, kind, {
        isPro: isProActive(prev),
        id: newId(),
        ...(label ? { label } : {}),
      });
      credited = next.events[next.events.length - 1]?.amount ?? 0;
      return next;
    });
    return credited;
  };

  const redeemPro = (): boolean => {
    let ok = false;
    setGamification((prev) => {
      const result = redeemXpForPro(prev);
      ok = result.ok;
      return result.state;
    });
    return ok;
  };

  const countReferralFriend = (): boolean => {
    let rewarded = false;
    setGamification((prev) => {
      const result = recordReferralFriend(prev);
      rewarded = result.rewarded;
      return result.state;
    });
    return rewarded;
  };

  const grantProDays = (days: number): void => {
    if (!Number.isFinite(days) || days <= 0) return;
    setGamification((prev) => ({ ...prev, proUntil: extendProUntil(prev, Math.trunc(days)) }));
  };

  const grantProUntil = (isoDate: string): void => {
    if (!isoDate || Number.isNaN(Date.parse(isoDate))) return;
    setGamification((prev) => {
      const current = prev.proUntil ? Date.parse(prev.proUntil) : NaN;
      const next = Date.parse(isoDate);
      const keepIfLater = Number.isFinite(current) && current > next ? prev.proUntil : isoDate;
      return { ...prev, proUntil: keepIfLater };
    });
  };

  // The theme setter: state + device persistence (ProfileSettings calls this).
  const setTheme = (next: ThemeChoice) => {
    setThemeState(next);
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      // storage unavailable: theme applies for this session only
    }
  };

  // Apply the chosen theme (light/dark/system) to the document root.
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = theme === "dark" || (theme === "system" && media.matches);
      document.documentElement.classList.toggle("dark", dark);
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme]);

  // Load curriculum subjects based on profile level and stream.
  const { levelId, streamId } = profile;
  useEffect(() => {
    if (!levelId) {
      setSubjects(starterSubjects);
      return;
    }
    const loaded = subjectsFor(levelId, streamId ?? null);
    // Map curriculum subjects to the in-memory Subject format. Curriculum
    // subjects carry no entered grades yet, so start with two empty slots.
    const mapped: Subject[] = loaded.map((s) => ({
      id: s.id,
      name: s.name,
      coefficient: s.coefficient.toString(),
      grades: ["", ""],
    }));
    setSubjects(mapped);
  }, [levelId, streamId]);

  // Persist the profile on this device (like the theme). Syncing to a server
  // happens explicitly from ProfileSettings via Supabase; there is no
  // `/api/save-profile` endpoint, so nothing is fetched here.
  useEffect(() => {
    try {
      window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    } catch {
      // storage unavailable: profile stays in memory only
    }
  }, [profile]);

  useEffect(() => {
    try {
      window.localStorage.setItem(GRADES_KEY, JSON.stringify(subjects));
    } catch {
      // Grades stay in memory if storage is unavailable.
    }
  }, [subjects]);

  return (
    <AppStoreContext.Provider
      value={{
        subjects,
        setSubjects,
        calculatedAverage,
        setCalculatedAverage,
        tasks,
        setTasks,
        profile,
        setProfile,
        questions,
        setQuestions,
        theme,
        setTheme,
        gamification,
        isPro,
        awardXp,
        redeemPro,
        countReferralFriend,
        grantProDays,
        grantProUntil,
      }}
    >
      {children}
    </AppStoreContext.Provider>
  );
}

export function useAppStore(): AppStore {
  const store = useContext(AppStoreContext);
  if (!store) throw new Error("useAppStore must be used inside AppStoreProvider");
  return store;
}

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
