import { Search, X } from "lucide-react";
import { useLanguage } from "@/store/language-store";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
}

/** Searches the sections of the app. Searching lessons and exams needs the content library. */
export function SearchBar({ value, onChange }: SearchBarProps) {
  const { t } = useLanguage();
  return (
    <div className="relative">
      <Search
        className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t("home.searchPlaceholder")}
        aria-label={t("home.searchLabel")}
        className="h-14 w-full rounded-2xl border bg-card ps-12 pe-12 text-base text-foreground shadow-lift outline-hidden placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/40 [&::-webkit-search-cancel-button]:hidden"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label={t("home.clearSearch")}
          className="absolute end-3 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted"
        >
          <X className="size-4" aria-hidden />
        </button>
      ) : null}
    </div>
  );
}
