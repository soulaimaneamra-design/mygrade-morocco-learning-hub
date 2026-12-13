import { createFileRoute, Link } from "@tanstack/react-router";

const sections = [
  { icon: "🎓", title: "إدارة الطلاب", description: "إدارة حسابات الطلاب وبياناتهم" },
  { icon: "👨‍🏫", title: "إدارة الأساتذة", description: "إدارة الأساتذة والأقسام" },
  { icon: "📚", title: "إدارة المواد", description: "المواد والمعاملات الدراسية" },
  { icon: "📊", title: "إدارة النقط", description: "متابعة النتائج والمعدلات" },
  { icon: "📨", title: "مركز الإشعارات", description: "إدارة التنبيهات والرسائل" },
  { icon: "✅", title: "صندوق الموافقات", description: "مراجعة الطلبات والموافقات" },
  { icon: "🤖", title: "المساعد الإداري", description: "مساعد ذكي لتنظيم الإدارة" },
  { icon: "📈", title: "التقارير التلقائية", description: "تقارير وإحصائيات المنصة" },
  { icon: "🗓️", title: "مركز المهام اليومية", description: "تنظيم ومتابعة المهام" },
  { icon: "⚙️", title: "مركز الأتمتة", description: "تنظيم العمليات المتكررة" },
  { icon: "🛠️", title: "الصيانة الطارئة", description: "إعدادات صيانة المنصة" },
  { icon: "📜", title: "سجل التغييرات", description: "متابعة التعديلات والأنشطة" },
  { icon: "⚡", title: "الإجراءات السريعة", description: "الوصول السريع للأدوات" },
  { icon: "📝", title: "القوالب", description: "قوالب جاهزة للمهام والرسائل" },
  { icon: "❓", title: "مركز المساعدة", description: "المساعدة والإرشادات" },
  { icon: "💰", title: "مراقبة التكاليف", description: "متابعة استهلاك الخدمات" },
];

function AdminPage() {
  return (
    <main className="min-h-screen bg-background px-4 py-6 pb-24 text-foreground sm:px-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">MyGrade Morocco</p>
            <h1 className="text-2xl font-bold">لوحة تحكم المدير</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              الإدارة المركزية للمنصة التعليمية
            </p>
          </div>
          <Link to="/" className="rounded-xl border px-4 py-2 text-sm font-medium">
            الرئيسية
          </Link>
        </header>

        <section className="rounded-2xl bg-primary p-6 text-primary-foreground">
          <p className="text-sm opacity-80">مرحباً بك في MyGrade</p>
          <h2 className="mt-2 text-2xl font-bold">مركز الإدارة والتحكم</h2>
          <p className="mt-2 text-sm opacity-80">
            تحكم في أقسام المنصة وتابع أعمال الإدارة من مكان واحد.
          </p>
        </section>

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["🎓", "الطلاب"],
            ["👨‍🏫", "الأساتذة"],
            ["📚", "المواد"],
            ["📊", "التقارير"],
          ].map(([icon, title]) => (
            <div key={title} className="rounded-2xl border bg-card p-4">
              <span className="text-2xl">{icon}</span>
              <p className="mt-2 font-semibold">{title}</p>
              <p className="mt-1 text-xs text-muted-foreground">بانتظار ربط البيانات</p>
            </div>
          ))}
        </section>

        <section>
          <h2 className="mb-3 text-lg font-bold">أقسام الإدارة</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {sections.map((item) => (
              <article key={item.title} className="flex items-center gap-3 rounded-2xl border bg-card p-4">
                <span className="text-3xl">{item.icon}</span>
                <div className="min-w-0">
                  <h3 className="font-semibold">{item.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>
                  <span className="mt-2 inline-block rounded-full bg-muted px-2 py-1 text-xs text-muted-foreground">
                    قيد التطوير
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>

        <p className="text-center text-xs text-muted-foreground">
          واجهة الإدارة الأولية — الوظائف والصلاحيات الفعلية لم تُفعّل بعد.
        </p>
      </div>
    </main>
  );
}

export const Route = createFileRoute("/admin")({
  component: AdminPage,
});
