import { Link } from "@tanstack/react-router";
import { navItems } from "@/data/navigation";
import { useLanguage } from "@/store/language-store";
import { useRouterState } from "@tanstack/react-router";

export function BottomNav() {
  const { t } = useLanguage();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  if (pathname === "/login") return null;
  return (
    <nav
      aria-label={t("nav.main_navigation") || "التنقل الرئيسي"}
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] shadow-lift backdrop-blur-md"
    >
      <ul className="mx-auto grid max-w-md grid-cols-6">
        {navItems.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <Link
              to={to}
              activeOptions={{ exact: to === "/", includeSearch: false }}
              className="group flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors outline-hidden focus-visible:text-primary data-[status=active]:text-primary"
            >
              <span className="grid h-8 w-12 place-items-center rounded-full transition-colors group-data-[status=active]:bg-primary group-data-[status=active]:text-primary-foreground">
                <Icon className="size-5" aria-hidden />
              </span>
              {t(label)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
