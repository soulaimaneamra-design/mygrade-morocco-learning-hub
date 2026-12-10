import { Calculator, GraduationCap, Home, Sparkles, User, type LucideIcon } from "lucide-react";

export type NavPath = "/" | "/grades" | "/study" | "/assistant" | "/profile";

export interface NavItem {
  to: NavPath;
  label: string;
  icon: LucideIcon;
}

/** Bottom navigation tabs, in display order. Add a tab here and create its route file. */
export const navItems: NavItem[] = [
  { to: "/", label: "الرئيسية", icon: Home },
  { to: "/grades", label: "النقط", icon: Calculator },
  { to: "/study", label: "الدراسة", icon: GraduationCap },
  { to: "/assistant", label: "المساعد", icon: Sparkles },
  { to: "/profile", label: "حسابي", icon: User },
];
