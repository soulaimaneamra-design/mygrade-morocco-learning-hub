export function SampleTag({ label = "مثال توضيحي" }: { label?: string }) {
  return (
    <span className="shrink-0 rounded-full border border-dashed border-primary/40 px-2 py-0.5 text-[11px] font-medium text-secondary-foreground">
      {label}
    </span>
  );
}
