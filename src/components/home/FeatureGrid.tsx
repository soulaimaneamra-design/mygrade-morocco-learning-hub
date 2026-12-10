import type { Feature } from "@/data/features";
import { FeatureCard } from "./FeatureCard";

export function FeatureGrid({ features }: { features: Feature[] }) {
  if (features.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed bg-card p-6 text-center text-sm text-muted-foreground">
        لا يوجد قسم بهذا الاسم. جرّب كلمة أخرى مثل «دروس» أو «معدل».
      </p>
    );
  }
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
      {features.map((feature) => (
        <li key={feature.id}>
          <FeatureCard feature={feature} />
        </li>
      ))}
    </ul>
  );
}
