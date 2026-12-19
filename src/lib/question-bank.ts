import { supabase } from "@/integrations/supabase/client";
import { curriculumLevelLabel, branchesForLevel } from "@/data/levels";

export interface LevelQuestion {
  id: string;
  levelId: string;
  streamId: string | null;
  subject: string;
  question: string;
  expression?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const bank: LevelQuestion[] = [
  { id:"p6-math",levelId:"p6",streamId:null,subject:"الرياضيات",question:"احسب 25% من 80",options:["15","20","25","30"],correctIndex:1,explanation:"25% = الربع، والربع من 80 هو 20."},
  { id:"p6-ar",levelId:"p6",streamId:null,subject:"اللغة العربية",question:"اختر جمع كلمة «قلم»",options:["أقلام","قلمان","قليمة","قلامة"],correctIndex:0,explanation:"جمع قلم هو أقلام."},
  { id:"c3-math",levelId:"c3",streamId:null,subject:"الرياضيات",question:"حل المعادلة 3x-6=12",options:["x=2","x=4","x=6","x=9"],correctIndex:2,explanation:"نضيف 6 للطرفين ثم نقسم على 3: x=6."},
  { id:"c3-svt",levelId:"c3",streamId:null,subject:"علوم الحياة والأرض",question:"أين تتم عملية التنفس الخلوي أساسا؟",options:["الميتوكندري","النواة","الجهاز الهضمي","الأغشية"],correctIndex:0,explanation:"تتم مراحل التنفس الخلوي الأساسية داخل الميتوكندري."},
  { id:"tc-math",levelId:"tc",streamId:null,subject:"الرياضيات",question:"إذا كان f(x)=2x+3، فما f(4)؟",options:["8","11","12","14"],correctIndex:1,explanation:"نعوض x بـ 4: f(4)=2×4+3=11."},
  { id:"tc-pc",levelId:"tc",streamId:null,subject:"الفيزياء والكيمياء",question:"ما وحدة شدة التيار؟",options:["الفولت","الأمبير","الأوم","الواط"],correctIndex:1,explanation:"تقاس شدة التيار بالأمبير."},
  { id:"b1-exp",levelId:"b1",streamId:"b1-exp",subject:"الفيزياء والكيمياء",question:"ما العلاقة بين الطول الموجي والسرعة والتردد؟",options:["v=λ/f","v=λ×f","λ=v×f","f=v×λ"],correctIndex:1,explanation:"سرعة انتشار الموجة تساوي حاصل ضرب التردد في الطول الموجي: v=λf."},
  { id:"b1-math",levelId:"b1",streamId:"b1-math",subject:"الرياضيات",question:"نهاية المتتالية 1/n عندما n يميل إلى +∞ هي",options:["0","1","+∞","-∞"],correctIndex:0,explanation:"كلما كبر n اقتربت القيمة من الصفر."},
  { id:"b1-econ",levelId:"b1",streamId:"b1-economics",subject:"الاقتصاد والتدبير",question:"ما الذي يفسر التضخم؟",options:["ارتفاع عام ومستمر للأسعار","انخفاض عدد السكان","ارتفاع الصادرات فقط","ثبات كل الأسعار"],correctIndex:0,explanation:"التضخم هو ارتفاع عام ومستمر في المستوى العام للأسعار."},
  { id:"b1-letters",levelId:"b1",streamId:"b1-letters",subject:"اللغة العربية",question:"في التشبيه «العلم نور»، الركن الأكبر هو",options:["وجه الشبه","المشبه به","المشبه","أداة التشبيه"],correctIndex:2,explanation:"العلم هو المشبه و«نور» المشبه به."},
  { id:"b1-elec",levelId:"b1",streamId:"b1-tech-elec",subject:"الكهرباء",question:"القانون الذي يربط التوتر وشدة التيار والمقاومة هو",options:["قانون أوم","قانون نيوتن","قانون بويل","قانون أرخميدس"],correctIndex:0,explanation:"قانون أوم: U=RI."},
  { id:"b1-mech",levelId:"b1",streamId:"b1-tech-mech",subject:"الميكانيك",question:"أي كمية قوة؟",options:["المسافة","الكتلة","القوة","الزمن"],correctIndex:2,explanation:"القوة كمية متجهة تقاس بالنيوتن."},
  { id:"b2-pc",levelId:"b2",streamId:"b2-pc",subject:"الفيزياء والكيمياء",question:"في دارة RC، ثابت الزمن τ يساوي",options:["R+C","R×C","R/C","C/R"],correctIndex:1,explanation:"ثابت الزمن في دارة RC هو τ=RC."},
  { id:"b2-svt",levelId:"b2",streamId:"b2-svt",subject:"علوم الحياة والأرض",question:"أين يحدث تضاعف الحمض النووي؟",options:["النواة","الغشاء السيتوبلازمي","جدار الخلية","الليزوزوم"],correctIndex:0,explanation:"التضاعف شبه المحافظ لـ ADN يحدث في نواة الخلية."},
  { id:"b2-math",levelId:"b2",streamId:"b2-math-a",subject:"الرياضيات",question:"اشتقاق الدالة ln(x) هو",options:["1/x","ln(x)","x","e^x"],correctIndex:0,explanation:"المشتقة الأولى للدالة ln(x) هي 1/x."},
  { id:"b2-math-b",levelId:"b2",streamId:"b2-math-b",subject:"الرياضيات",question:"العدد i يحقق",options:["i²=1","i²=-1","i²=i","i²=0"],correctIndex:1,explanation:"الوحدة التخيلية i تحقق i²=-1."},
  { id:"b2-econ",levelId:"b2",streamId:"b2-economics",subject:"الاقتصاد والتدبير",question:"إحدى وظائف النقود هي",options:["وسيلة للاستهلاك فقط","مقياس للقيمة","مادة خام","منتج صناعي"],correctIndex:1,explanation:"النقود مقياس للقيمة ووسيلة للتبادل والتراكم."},
  { id:"b2-acct",levelId:"b2",streamId:"b2-accounting",subject:"التدبير المحاسباتي",question:"هل زيادة الأصول تُسجل في خانة؟",options:["دائما مدين","دائما دائن","لا تسجل","حسب الوضع"],correctIndex:0,explanation:"زيادة الأصول تُسجل مدينا، ونقصها دائنا."},
  { id:"b2-letters",levelId:"b2",streamId:"b2-letters",subject:"اللغة العربية",question:"الجملة «الجو بارد» هي",options:["جملة اسمية","جملة فعلية","جملة شرطية","جملة استفهامية"],correctIndex:0,explanation:"تبدأ الجملة باسم وتسمى جملة اسمية."},
];

export function activeLevelBranchLabel(levelId: string, streamId: string | null): string {
  const level = curriculumLevelLabel(levelId);
  if (!streamId) return `أسئلة ${level}`;
  const branch = branchesForLevel(levelId).find((item) => item.id === streamId)?.label;
  return branch ? `أسئلة ${level} · ${branch}` : `أسئلة ${level}`;
}

export function getBuiltInQuestions(levelId: string, streamId: string | null): LevelQuestion[] {
  return bank.filter((q) => q.levelId === levelId && (!streamId || q.streamId === null || q.streamId === streamId));
}

export async function fetchSupabaseQuestions(levelId: string, streamId: string | null): Promise<LevelQuestion[]> {
  try {
    const { data, error } = await supabase
      .from("questions")
      .select("*")
      .eq("is_published", true);
    if (error) throw error;
    const rows = (data ?? []) as Record<string, unknown>[];
    return rows
      .filter((row) => String(row.level_id ?? row.level ?? row.niveau ?? "") === levelId)
      .filter((row) => {
        const rowStream = String(row.stream_id ?? row.stream ?? "");
        return !streamId || !rowStream || rowStream === streamId;
      })
      .map((row, index) => {
        const options = Array.isArray(row.options) ? row.options.map(String) : [];
        return {
          id: String(row.id ?? `supabase-question-${index}`),
          levelId,
          streamId: row.stream_id ? String(row.stream_id) : null,
          subject: String(row.subject_name ?? row.subject ?? "مادة"),
          question: String(row.question ?? row.title ?? ""),
          expression: row.expression ? String(row.expression) : undefined,
          options,
          correctIndex: Number(row.correct_index ?? 0),
          explanation: String(row.explanation ?? "تحقق من الخطوات واعتماد المعطيات."),
        };
      })
      .filter((q) => q.question && q.options.length >= 2);
  } catch {
    return [];
  }
}
