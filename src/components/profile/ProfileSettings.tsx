import type { ReactNode } from "react";
import { Check, Monitor, Moon, Sun, UserRound } from "lucide-react";
import { Notice } from "@/components/shared/Notice";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { schoolLevelGroups } from "@/data/levels";
import { cn } from "@/lib/utils";
import { useAppStore, type ThemeChoice } from "@/store/app-store";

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
  { id: "ar", label: "العربية", available: true },
  { id: "fr", label: "Français", available: false },
  { id: "en", label: "English", available: false },
] as const;

const themes: { id: ThemeChoice; label: string; icon: typeof Sun }[] = [
  { id: "light", label: "فاتح", icon: Sun },
  { id: "dark", label: "داكن", icon: Moon },
  { id: "system", label: "تلقائي", icon: Monitor },
];

export function ProfileSettings() {
  const { profile, setProfile, theme, setTheme } = useAppStore();

  return (
    <div className="space-y-4">
      <Card title="معلومات الحساب" aside={<StatusBadge status="backend" />}>
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
          <span className="grid size-14 place-items-center rounded-full bg-primary-soft text-primary">
            <UserRound className="size-7" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold">{profile.name.trim() || "تلميذ(ة) زائر(ة)"}</p>
            <p className="text-xs text-muted-foreground">لم يتم تسجيل الدخول</p>
          </div>
        </div>
        <label className="mt-4 block">
          <span className="mb-1 block text-[11px] text-muted-foreground">الاسم</span>
          <input
            value={profile.name}
            onChange={(e) => setProfile((prev) => ({ ...prev, name: e.target.value }))}
            placeholder="اكتب اسمك"
            maxLength={40}
            className={field}
          />
        </label>
        <button
          type="button"
          disabled
          className="mt-3 h-12 w-full rounded-xl bg-primary font-semibold text-primary-foreground opacity-50"
        >
          تسجيل الدخول غير متاح بعد
        </button>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          إنشاء الحسابات وتسجيل الدخول والبريد الإلكتروني تتطلب خادماً، ولم تُضف بعد.
        </p>
      </Card>

      <Card title="المستوى الدراسي">
        <label className="block">
          <span className="mb-1 block text-[11px] text-muted-foreground">اختر مستواك</span>
          <select
            value={profile.levelId}
            onChange={(e) => setProfile((prev) => ({ ...prev, levelId: e.target.value }))}
            aria-label="المستوى الدراسي"
            className={field}
          >
            <option value="">لم يُحدَّد</option>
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

      <Card title="لغة التطبيق">
        <ul className="space-y-2">
          {languages.map((language) => (
            <li
              key={language.id}
              aria-current={language.available ? "true" : undefined}
              className={cn(
                "flex h-12 items-center justify-between rounded-xl border px-3 text-sm font-medium",
                language.available ? "border-primary bg-primary-soft" : "text-muted-foreground",
              )}
            >
              <span>{language.label}</span>
              {language.available ? (
                <Check className="size-4 text-primary" aria-label="اللغة الحالية" />
              ) : (
                <StatusBadge status="soon" />
              )}
            </li>
          ))}
        </ul>
      </Card>

      <Card title="المظهر">
        <div role="radiogroup" aria-label="المظهر" className="grid grid-cols-3 gap-2">
          {themes.map(({ id, label, icon: Icon }) => (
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
              {label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">يُحفظ المظهر على هذا الهاتف.</p>
      </Card>

      <Notice tone="backend">
        الاسم والمستوى يبقيان ما دام التطبيق مفتوحاً فقط. حفظهما في حسابك يتطلب خادماً.
      </Notice>
    </div>
  );
}
