/**
 * Multi-language dictionary for MyGrade application.
 * Supports: Arabic (ar), French (fr), English (en)
 * Direction: Arabic is RTL, French/English are LTR
 */

// Application strings organized by section
export const translations = {
  // Language selection
  language: {
    arabic: "العربية",
    french: "Français",
    english: "English",
    selectLanguage: "لغة التطبيق",
    arabicLabel: "العربية",
    frenchLabel: "Français",
    englishLabel: "English",
  },

  // Home page
  home: {
    welcomeTitle: "مرحباً بك 👋",
    welcomeSubtitle: "رفيقك الدراسي من الابتدائي إلى الثانية باكالوريا: نقطك، دروسك وامتحاناتك في مكان واحد.",
    questionOfTheDay: "سؤال اليوم",
    questionOfTheDaySubtitle: "MCQ يومي من اختبارات وطنية وجهوية",
    sixtySecondChallenge: "تحدي الـ 60 ثانية",
    sixtySecondChallengeSubtitle: "5 أسئلة سريعة هيا ن challengfiez votre ami!",
    seeAllFeatures: "شاهد كل الميزات",
    progressTitle: "تقدمك الدراسي",
    noProgressText: "ابدأ باختيار مستواك ومستوى لغتك لرؤية تقدمك",
  },

  // Navigation
  navigation: {
    home: "الرئيسية",
    grades: "النقط",
    study: "الدراسة",
    assistant: "المساعد",
    profile: "حسابي",
  },

  // Profile page
  profile: {
    title: "حسابي",
    subtitle: "الحساب، المستوى، اللغة والمظهر",
    accountInfo: "معلومات الحساب",
    level: "المستوى الدراسي",
    language: "لغة التطبيق",
    appearance: "المظهر",
    nameLabel: "الاسم",
    namePlaceholder: "اكتب اسمك",
    saveChanges: "حفظ التغييرات",
    syncStatus: "مزامنة مع حسابك على الخادم",
    offlineNote: "التعديلات تُحفظ على هذا الجهاز فقط. لتسجيل الدخول ومزامنة الاسم والمستوى مع حسابك في Supabase، يُحتاج تفعيل تسجيل الدخول (قيد التطوير).",
  },

  // Grade calculator
  grades: {
    title: "حاسبة المعدل",
    calculateYourGrade: "احسب معدلك",
    selectLevel: "حدد مستواك",
    selectStream: "حدد المسار",
    addGrades: "أضف الدرجات",
    coefficient: "المعامل",
    gradeOutOf20: "من 20",
    overallAverage: "المعدل العام",
    mention: "التقدير",
    needToPass: "ماذا أحتاج لنجاح؟",
    requiredGrade: "المعدل المطلوب",
    message: "الرسالة",
  },

  // Study page
  study: {
    title: "الدراسة",
    lessons: "مكتبة الدروس",
    exams: "مكتبة الامتحانات",
    planner: "مخطط المراجعة",
    notebook: "الدفتر الرقمي",
    questionOfTheDay: "سؤال اليوم",
    challengeFriend: "تحدي صديقك",
  },

  // Assistant
  assistant: {
    title: "المساعد الذكي",
    askAQuestion: "اسأل واحصل على شرح مبسط",
    placeholder: "اكتب سؤالك هنا...",
    examples: "أمثلة",
    explainPythagoras: "اشرح لي مبرهنة فيثاغورس",
    reviseExam: "كيف أراجع للامتحان الجهوي؟",
    summarizeLesson: "لخّص لي درس التنفس الخلوي",
  },

  // Guidance page (new)
  guidance: {
    title: "التوجيه المدرسي والجامعي",
    middleSchool: "الإعدادي",
    baccalaureate: "الباكالوريا",
    exploreStreams: "استكشاف المسارات",
    ensa: "الENSACase: école nationale supérieure d'architecture et de paysage",
    encg: "الENCGCase: école nationale de commerce et de gestion",
    cpge: "CPGECase: classes préparatoires aux grandes écoles",
    medicine: "الطب",
    pharmacy: "الصيدلة",
    est: "ESTCase: école supérieure des technologies",
    ofppt: "OFPPTCase:Office de la formation professionnelle et de la promotion technique",
    admissionRequirements: "متطلبات القبول",
    indicativeThresholds: "المؤشرات التقديرية",
    middleSchoolStreams: {
      sciences: "علوم",
      letters: "آداب وإنسانية",
      economics: "اقتصاديات",
      tech: "تقنيات",
    },
    baccalaureateStreams: {
      sciencesExp: "علوم تجريبية",
      sciencesMath: "علوم رياضية",
      letters: "آداب وعلوم إنسانية",
      economics: "علوم اقتصادية وتدبير",
      tech: "علوم وتكنولوجيات",
    },
  },

  // Common UI
  ui: {
    submit: "إرسال",
    cancel: "إلغاء",
    learnMore: "اعرف المزيد",
    close: "إغلاق",
    save: "حفظ",
    error: "حدث خطأ",
    tryAgain: "حاول مرة أخرى",
    requiredField: "حقل مطلوب",
  },

  // Status / badges
  status: {
    ready: "جاهز",
    soon: "قريباً",
    backend: "يحتاج خادم",
  },
};