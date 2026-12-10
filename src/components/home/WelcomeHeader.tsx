import { Logo } from "@/components/shared/Logo";

export function WelcomeHeader() {
  return (
    <header className="bg-hero rounded-b-[2rem] px-5 pt-6 pb-16 text-primary-foreground">
      <div className="mx-auto max-w-3xl">
        <Logo />
        <h1 className="mt-7 text-3xl leading-snug font-semibold">مرحباً بك 👋</h1>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-primary-foreground/85">
          رفيقك الدراسي من الابتدائي إلى الثانية باكالوريا: نقطك، دروسك وامتحاناتك في مكان واحد.
        </p>
      </div>
    </header>
  );
}
