import {
  Calculator,
  GraduationCap,
  Home,
  LogIn,
  Sparkles,
  Trophy,
  User,
  type LucideIcon,
} from "lucide-react";

export type NavPath =
  | "/"
  | "/grades"
  | "/study"
  | "/assistant"
  | "/profile"
  | "/rewards"
  | "/pro"
  | "/login";

export interface NavItem {
  to: NavPath;
  label: string;
  icon: LucideIcon;
}

/** Bottom navigation tabs, in display order. Add a tab here and create its route file. */
export const navItems: NavItem[] = [
  { to: "/", label: "nav.home", icon: Home },
  { to: "/grades", label: "nav.grades", icon: Calculator },
  { to: "/study", label: "nav.study", icon: GraduationCap },
  { to: "/assistant", label: "nav.assistant", icon: Sparkles },
  { to: "/rewards", label: "nav.rewards", icon: Trophy },
  { to: "/profile", label: "nav.profile", icon: User },
];
