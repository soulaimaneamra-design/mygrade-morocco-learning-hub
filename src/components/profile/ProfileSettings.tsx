import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { studentProfile } from "@/lib/mygrade-student";
import { Check, Crown, Monitor, Moon, Sparkles, Sun, Trophy, UserRound } from "lucide-react";
import { FeedbackModal } from "./FeedbackModal";
import { ProBadge } from "@/components/rewards/ProBadge";
import { proDaysRemaining } from "@/lib/gamification";
import { Notice } from "@/components/shared/Notice";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { schoolLevelGroups } from "@/data/levels";
import { cn } from "@/lib/utils";
import { useAppStore, type ThemeChoice } from "@/store/app-store";
import { useLanguage } from "@/store/language-store";

const field =
  "h-11 w-full rounded-xl border bg-background px-3 text-sm outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40";

function Card({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl border bg-card p-4 shadow-soft">
      <div className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <h2 className="truncate text-base font-semibold">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

const languages = [
  { id: "ar", label: "العربية", available: true, rtl: true },
  { id: "fr", label: "Français", available: true, rtl: false },
  { id: "en", label: "English", available: true, rtl: false },
] as const;

const themes: { id: ThemeChoice; icon: typeof Sun }[] = [
  { id: "light", icon: Sun },
  { id: "dark", icon: Moon },
  { id: "system", icon: Monitor },
];

export function ProfileSettings() {
  const { profile, setProfile, gamification, isPro } = useAppStore();
  const { theme, setTheme } = useAppStore();
  const { language, setLanguage, t } = useLanguage();
  const proDays = proDaysRemaining(gamification);
  /** "synced" when a Supabase session exists and the profile was loaded/saved to the server. */
  const [sync, setSync] = useState<"checking" | "synced" | "offline">("checking");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const { data } = await studentProfile.get(); // throws only on network error
        if (!mounted) return;
        if (data) {
          setSync("synced");
          setProfile({ name: data.full_name, levelId: data.level_id ?? "", streamId: data.stream_id ?? null });
        } else {
          setSync("offline");
        }
      } catch {
        if (!mounted) return;
        setSync("offline");
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const save = async () => {
    setError(null);
    setProfile({ name: profile.name, levelId: profile.levelId, streamId: profile.streamId });
    if (sync !== "synced") {
      // No session yet: edits are kept on this device only.
      return;
    }
    try {
      const { error: supabaseError } = await studentProfile.update(
        profile.name,
        profile.levelId,
      );
      if (supabaseError) throw supabaseError;
      setSync("synced");
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذّر حفظ التعديلات في الخادم");
    }
  };

  const signedIn = sync === "synced";

  return (
    <div className="space-y-4">
      <Card
        title={t("profile.accountInfo")}
        aside={<StatusBadge status={signedIn ? "ready" : "backend"} />}
      >
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
          <span className="grid size-14 place-items-center rounded-full bg-primary-soft text-primary">
            <UserRound className="size-7" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="flex items-center gap-1.5">
              <span className="truncate font-semibold">
                {profile.name.trim() || t("profile.guest")}
              </span>
              {isPro ? <ProBadge /> : null}
            </p>
            <p className="text-xs text-muted-foreground">
              {signedIn ? t("profile.synced") : t("profile.notSignedIn")}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-primary-soft p-3 text-center">
            <p className="flex items-center justify-center gap-1 font-display text-lg font-semibold text-primary" dir="ltr">
              <Sparkles className="size-4" aria-hidden />
              {gamification.xp.toLocaleString("en-US")} XP
            </p>
            <p className="text-[11px] text-muted-foreground">{t("profile.xp")}</p>
          </div>
          <div className="rounded-xl bg-muted p-3 text-center">
            <p className="flex items-center justify-center gap-1 text-lg font-semibold" dir="ltr">
              <Crown className="size-4 text-amber-500" aria-hidden />
              {isPro
                ? `${proDays} ${language === "ar" ? (proDays === 1 ? "يوم" : "أيام") : language === "fr" ? (proDays === 1 ? "jour" : "jours") : (proDays === 1 ? "day" : "days")}`
                : t("profile.free")}
            </p>
            <p className="text-[11px] text-muted-foreground">{t("profile.proStatus")}</p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <Link
            to="/rewards"
            className="flex h-11 items-center justify-center gap-2 rounded-xl border bg-background text-sm font-semibold outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
          >
            <Trophy className="size-4 text-amber-500" aria-hidden />
            {t("profile.rewardsLink")}
          </Link>
          <Link
            to="/pro"
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-amber-400 text-sm font-semibold text-amber-950 outline-hidden focus-visible:ring-3 focus-visible:ring-amber-500/50"
          >
            <Crown className="size-4" aria-hidden />
            {isPro ? t("profile.managePro") : t("profile.upgradePro")}
          </Link>
        </div>

        <div className="mt-2">
          <FeedbackModal />
        </div>

        {error && <Notice className="mt-3">{error}</Notice>}
        {!signedIn && sync !== "checking" && (
          <Notice className="mt-3">
            {t("profile.offlineNote")}
          </Notice>
        )}

        <label className="mt-4 block">
          <span className="mb-1 block text-[11px] text-muted-foreground">{t("profile.name")}</span>
          <input
            value={profile.name}
            onChange={(e) =>
              setProfile((prev) => ({ ...prev, name: e.target.value }))
            }
            placeholder={t("profile.namePlaceholder")}
            maxLength={40}
            className={field}
          />
        </label>
        <button type="button" onClick={save} className="mt-3 h-12 w-full rounded-xl bg-primary font-semibold text-primary-foreground">
          {t("profile.saveChanges")}
        </button>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          {t("profile.profileStorageNote")}
        </p>
      </Card>

      <Card title={t("profile.level")}>
        <label className="block">
          <span className="mb-1 block text-[11px] text-muted-foreground">{t("profile.selectLevel")}</span>
          <select
            value={profile.levelId}
            onChange={(e) => setProfile((prev) => ({ ...prev, levelId: e.target.value }))}
            aria-label={t("profile.level")}
            className={field}
          >
            <option value="">{t("profile.unspecified")}</option>
            {schoolLevelGroups.map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.levels.map((level) => (
                  <option key={level.id} value={level.id}>
                    {level.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      </Card>

      <Card title={t("profile.appLanguage")}>
        <ul className="space-y-2">
          {languages.map((languageOption) => (
            <li key={languageOption.id}>
              <button
                type="button"
                aria-current={languageOption.id === language ? "true" : undefined}
                onClick={() => setLanguage(languageOption.id)}
                className={cn(
                  "flex h-12 w-full items-center justify-between rounded-xl border px-3 text-sm font-medium",
                  languageOption.id === language
                    ? "border-primary bg-primary-soft"
                    : "bg-background text-muted-foreground",
                )}
              >
                <span>{languageOption.label}</span>
                {languageOption.id === language ? (
                  <Check className="size-4 text-primary" aria-label={t("profile.currentLanguage")} />
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      </Card>

      <Card title={t("profile.appearance")}>
        <div role="radiogroup" aria-label={t("profile.appearance")} className="grid grid-cols-3 gap-2">
          {themes.map(({ id, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={theme === id}
              onClick={() => setTheme(id)}
              className={cn(
                "flex h-20 flex-col items-center justify-center gap-1.5 rounded-xl border text-sm font-medium outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40",
                theme === id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-background text-muted-foreground",
              )}
            >
              <Icon className="size-5" aria-hidden />
              {t(`profile.${id}`)}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{t("profile.themeSaved")}</p>
      </Card>

    </div>
  );
}
