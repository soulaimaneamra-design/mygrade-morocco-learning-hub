import { Link } from "@tanstack/react-router";
import type { Feature } from "@/data/features";
import { StatusBadge } from "@/components/shared/StatusBadge";

export function FeatureCard({ feature }: { feature: Feature }) {
  const Icon = feature.icon;
  const className =
    "flex h-full flex-col rounded-2xl border bg-card p-4 shadow-soft outline-hidden transition-transform focus-visible:ring-3 focus-visible:ring-ring/40 active:scale-[0.98]";
  const body = (
    <>
      <span className="grid size-11 place-items-center rounded-xl bg-primary-soft text-primary">
        <Icon className="size-5" aria-hidden />
      </span>
      <h3 className="mt-3 text-[15px] font-semibold text-foreground">{feature.title}</h3>
      <p className="mt-1 flex-1 text-xs leading-relaxed text-muted-foreground">
        {feature.description}
      </p>
      <StatusBadge status={feature.status} className="mt-3 self-start" />
    </>
  );

  return feature.tab ? (
    <Link to="/study" search={{ tab: feature.tab }} className={className}>
      {body}
    </Link>
  ) : (
    <Link to={feature.to} className={className}>
      {body}
    </Link>
  );
}
