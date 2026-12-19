import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Check, Crown, Monitor, Moon, Sparkles, Sun, Trophy, UserRound, Upload, KeyRound, LogOut, Share2 } from "lucide-react";
import { toast } from "sonner";
import { FeedbackModal } from "./FeedbackModal";
import { ProBadge } from "@/components/rewards/ProBadge";
import { proDaysRemaining } from "@/lib/gamification";
import { Notice } from "@/components/shared/Notice";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { branchesForLevel, schoolLevelGroups } from "@/data/levels";
import { cn } from "@/lib/utils";
import { useAppStore, type ThemeChoice } from "@/store/app-store";
import { useLanguage } from "@/store/language-store";
import { supabase } from "@/integrations/supabase/client";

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
  const [email, setEmail] = useState("");
  const [branch, setBranch] = useState("");
  const [age, setAge] = useState("");
  const [studyLanguage, setStudyLanguage] = useState<"biof" | "arabic">("arabic");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [isEmailAccount, setIsEmailAccount] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          setSync("offline");
          return;
        }
        setEmail(user.email ?? "");
        const providers = user.app_metadata?.providers as string[] | undefined;
        setIsEmailAccount(!providers?.length || providers.includes("email"));
        const googleAvatar = user.user_metadata?.avatar_url ?? user.user_metadata?.picture;
        const { data } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .maybeSingle();
        if (!mounted) return;
        if (data) {
          setSync("synced");
          const row = data as Record<string, unknown>;
          setProfile({
            name: String(row.full_name ?? ""),
            levelId: String(row.level_id ?? ""),
            streamId: (row.branch as typeof profile.streamId) ?? null,
            languageTrack: row.study_language === "biof" ? "biof" : "arabic",
          });
          setBranch(String(row.branch ?? ""));
          setAge(row.age == null ? "" : String(row.age));
          setStudyLanguage(row.study_language === "biof" ? "biof" : "arabic");
          setAvatarUrl(String(row.avatar_url ?? googleAvatar ?? ""));
          if (!row.avatar_url && googleAvatar) {
            await supabase.from("profiles").update({ avatar_url: googleAvatar }).eq("id", user.id);
          }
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
    setProfile({
      name: profile.name,
      levelId: profile.levelId,
      streamId: profile.streamId,
      languageTrack: studyLanguage === "biof" ? "biof" : "arabic",
    });
    if (sync !== "synced") {
      // No session yet: edits are kept on this device only.
      return;
    }
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("يجب تسجيل الدخول");
      const values = {
        full_name: profile.name,
        level_id: profile.levelId,
        branch: branch || null,
        age: age ? Number(age) : null,
        study_language: studyLanguage,
        avatar_url: avatarUrl || null,
      };
      const { error: supabaseError } = await supabase
        .from("profiles")
        .update(values)
        .eq("id", user.id);
      if (supabaseError) throw supabaseError;
      setSync("synced");
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذّر حفظ التعديلات في الخادم");
    }
  };

  const uploadAvatar = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("يجب تسجيل الدخول");
      const extension = file.name.split(".").pop()?.toLower() || "jpg";
      const path = `${user.id}/avatar.${extension}`;
      const { error: uploadError } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from("avatars").getPublicUrl(path);
      setAvatarUrl(data.publicUrl);
      await supabase.from("profiles").update({ avatar_url: data.publicUrl }).eq("id", user.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذّر رفع الصورة.");
    }
  };

  const changePassword = async () => {
    setPasswordMessage(null);
    if (password.length < 6) {
      setPasswordMessage("يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.");
      return;
    }
    if (password !== passwordConfirm) {
      setPasswordMessage("كلمتا المرور غير متطابقتين.");
      return;
    }
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setPasswordMessage(updateError ? updateError.message : "تم تغيير كلمة المرور بنجاح.");
    if (!updateError) {
      setPassword("");
      setPasswordConfirm("");
    }
  };

  const logout = async () => {
    await supabase.auth.signOut();
    window.location.assign("/login");
  };

  const shareApp = async () => {
    const url = window.location.origin;
    const text = t("profile.shareText");
    try {
      if (navigator.share) {
        await navigator.share({ title: "MyGrade", text, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success(t("profile.shareCopied"));
      }
    } catch {
      try {
        await navigator.clipboard.writeText(url);
        toast.success(t("profile.shareCopied"));
      } catch {
        toast.error(t("common.error"));
      }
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
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="تغيير صورة الحساب"
            className="relative grid size-16 place-items-center overflow-hidden rounded-full border-2 border-primary/20 bg-primary-soft text-primary outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
          >
            {avatarUrl ? (
              <img src={avatarUrl} alt="" className="size-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <UserRound className="size-8" aria-hidden />
            )}
            <span className="absolute inset-x-0 bottom-0 grid h-5 place-items-center bg-black/45 text-white">
              <Upload className="size-3" aria-hidden />
            </span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(event) => void uploadAvatar(event.target.files?.[0])}
          />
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
        {signedIn && (
          <>
            <label className="mt-3 block">
              <span className="mb-1 block text-[11px] text-muted-foreground">البريد الإلكتروني</span>
              <input value={email} readOnly dir="ltr" className={`${field} text-muted-foreground`} />
            </label>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <label className="block">
                <span className="mb-1 block text-[11px] text-muted-foreground">السن</span>
                <input type="number" min="5" max="100" value={age} onChange={(event) => setAge(event.target.value)} className={field} />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] text-muted-foreground">{t("profile.languageTrack")}</span>
                <select value={studyLanguage} onChange={(event) => setStudyLanguage(event.target.value as "biof" | "arabic")} className={field}>
                  <option value="biof">{t("profile.languageTrackBiof")}</option>
                  <option value="arabic">{t("profile.languageTrackArabic")}</option>
                </select>
              </label>
            </div>
          </>
        )}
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
            onChange={(e) => {
              setProfile((prev) => ({ ...prev, levelId: e.target.value, streamId: null }));
              setBranch("");
            }}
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
        <label className="mt-3 block">
          <span className="mb-1 block text-[11px] text-muted-foreground">{t("profile.languageTrack")}</span>
          <select
            value={profile.languageTrack}
            onChange={(event) => {
              const languageTrack = event.target.value === "biof" ? "biof" : "arabic";
              setStudyLanguage(languageTrack);
              setProfile((prev) => ({ ...prev, languageTrack }));
            }}
            className={field}
          >
            <option value="biof">{t("profile.languageTrackBiof")}</option>
            <option value="arabic">{t("profile.languageTrackArabic")}</option>
          </select>
        </label>
        {branchesForLevel(profile.levelId).length > 0 && (
          <label className="mt-3 block">
            <span className="mb-1 block text-[11px] text-muted-foreground">{t("profile.branch")}</span>
            <select
              value={branch}
              onChange={(event) => {
                setBranch(event.target.value);
                setProfile((prev) => ({ ...prev, streamId: event.target.value as typeof prev.streamId }));
              }}
              className={field}
            >
              <option value="">{t("profile.selectBranch")}</option>
              {branchesForLevel(profile.levelId).map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </select>
          </label>
        )}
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

      {signedIn && isEmailAccount ? (
        <Card title="تغيير كلمة المرور" aside={<KeyRound className="size-4 text-primary" aria-hidden />}>
          <input
            type="password"
            dir="ltr"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="كلمة المرور الجديدة"
            className={field}
          />
          <input
            type="password"
            dir="ltr"
            value={passwordConfirm}
            onChange={(event) => setPasswordConfirm(event.target.value)}
            placeholder="تأكيد كلمة المرور"
            className={`${field} mt-2`}
          />
          {passwordMessage ? <p className="mt-2 text-xs text-muted-foreground">{passwordMessage}</p> : null}
          <button type="button" onClick={() => void changePassword()} className="mt-3 h-11 w-full rounded-xl border font-semibold">
            تحديث كلمة المرور
          </button>
        </Card>
      ) : null}

      {signedIn ? (
        <button type="button" onClick={() => void logout()} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-destructive/30 text-sm font-semibold text-destructive">
          <LogOut className="size-4" aria-hidden /> {t("profile.logout")}
        </button>
      ) : null}

      <button type="button" onClick={() => void shareApp()} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border bg-card text-sm font-semibold text-primary">
        <Share2 className="size-4" aria-hidden /> {t("profile.shareApp")}
      </button>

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
