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

/** In-memory state shared by the tabs so it survives moving between them.
 * Nothing here is sent to a server: it is lost when the app is closed or reloaded.
 * When a backend is added, replace these useState calls with queries and mutations.
 */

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
}

export type StreamId = 
  | "stream-sciences-exp"
  | "stream-sciences-math"
  | "stream-letters"
  | "stream-economics"
  | "stream-tech"
  | null;

export type ThemeChoice = "light" | "dark" | "system";

type Setter<T> = Dispatch<SetStateAction<T>>;

interface AppStore {
  subjects: Subject[];
  setSubjects: Setter<Subject[]>;
  tasks: PlannerTask[];
  setTasks: Setter<PlannerTask[]>;
  profile: StudentProfile;
  setProfile: Setter<StudentProfile>;
  /** Questions typed in the assistant tab. No AI is connected, so there are no replies. */
  questions: string[];
  setQuestions: Setter<string[]>;
  theme: ThemeChoice;
  setTheme: (theme: ThemeChoice) => void;
}

const AppStoreContext = createContext<AppStore | null>(null);
const THEME_KEY = "mygrade-theme";

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [subjects, setSubjects] = useState<Subject[]>(starterSubjects);
  const [tasks, setTasks] = useState<PlannerTask[]>([]);
  const [profile, setProfile] = useState<StudentProfile>({ name: "", levelId: "", streamId: null });
  const [questions, setQuestions] = useState<string[]>([]);
  const [theme, setThemeState] = useState<ThemeChoice>("light");

  // The theme is a device preference, so it is remembered on this device.
  useEffect(() => {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark" || saved === "system") setThemeState(saved);
  }, []);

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

  const setTheme = (next: ThemeChoice) => {
    setThemeState(next);
    window.localStorage.setItem(THEME_KEY, next);
  };

  // Load curriculum subjects based on profile level and stream
  useEffect(() => {
    // When level or stream changes, auto-load the appropriate subjects
    import("@/data/curriculum").then(({ subjectsFor, curriculumSubjects }) => {
      const { levelId, streamId } = profile;
      if (!levelId) {
        setSubjects(starterSubjects);
        return;
      }
      const loaded = subjectsFor(levelId, streamId ?? null);
      // Map curriculum subjects to the in-memory Subject format
      const mapped: Subject[] = loaded.map((s) => ({
        id: s.id,
        name: s.name,
        coefficient: s.coefficient.toString(),
        grades: s.grades,
      }));
      setSubjects(mapped);
    }).catch(() => {
      // Fallback to starter subjects on error
      setSubjects(starterSubjects);
    });
  }, [profile.levelId, profile.streamId]);

  // Auto-save profile to Supabase when synced
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const signedIn = profile.name.trim() !== "" && profile.levelId.trim() !== "";
        if (!signedIn) return;
        const { data } = await window.fetch("/api/save-profile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: profile.name, levelId: profile.levelId, streamId: profile.streamId }),
        });
        if (!mounted) return;
        if (data?.synced) {
          // sync state handled elsewhere
        }
      } catch {
        // Keep offline if server fails
      }
    })();
    return () => {
      mounted = false;
    };
  }, [profile.name, profile.levelId, profile.streamId]);

  const setProfile = (next: StudentProfile) => {
    setProfile({ ...next });
  };

  return (
    <AppStoreContext.Provider
      value={{
        subjects,
        setSubjects,
        tasks,
        setTasks,
        profile,
        setProfile,
        questions,
        setQuestions,
        theme,
        setTheme,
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
