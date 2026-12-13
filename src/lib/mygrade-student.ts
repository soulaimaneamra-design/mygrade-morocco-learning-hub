import { supabase } from "@/integrations/supabase/client";

export type StudentProfile = {
  id: string;
  full_name: string;
  level_id: string | null;
};

export type StudentSubject = {
  id: string;
  name: string;
  coefficient: number;
};

export type StudentGrade = {
  id: string;
  subject_id: string;
  mark: number;
  title?: string;
};

export type StudySession = {
  id: string;
  title: string;
  subject_name: string | null;
  session_date: string;
  completed: boolean;
};

export const studentAuth = {
  async signUp(email: string, password: string, fullName: string, levelId: string) {
    return supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, level_id: levelId },
      },
    });
  },

  async signIn(email: string, password: string) {
    return supabase.auth.signInWithPassword({ email, password });
  },

  async signOut() {
    return supabase.auth.signOut();
  },

  async resetPassword(email: string) {
    return supabase.auth.resetPasswordForEmail(email);
  },

  async getUser() {
    return supabase.auth.getUser();
  },
};

export const studentProfile = {
  async get() {
    const { data: { user }, error: authError } =
      await supabase.auth.getUser();

    if (authError || !user) throw authError || new Error("يجب تسجيل الدخول");

    return supabase.from("profiles")
      .select("id, full_name, level_id")
      .eq("id", user.id)
      .single();
  },

  async update(fullName: string, levelId: string) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("يجب تسجيل الدخول");

    return supabase.from("profiles")
      .update({ full_name: fullName, level_id: levelId })
      .eq("id", user.id)
      .select()
      .single();
  },
};

export const studentSubjects = {
  async getAll() {
    return supabase.from("subjects")
      .select("*")
      .order("position");
  },

  async add(name: string, coefficient: number) {
    if (!name.trim() || coefficient <= 0) {
      throw new Error("تحقق من اسم المادة والمعامل");
    }

    return supabase.from("subjects")
      .insert({ name: name.trim(), coefficient })
      .select()
      .single();
  },

  async update(id: string, values: { name?: string; coefficient?: number }) {
    return supabase.from("subjects")
      .update(values)
      .eq("id", id)
      .select()
      .single();
  },

  async delete(id: string) {
    return supabase.from("subjects").delete().eq("id", id);
  },
};

export const studentGrades = {
  async getAll() {
    return supabase.from("grades").select("*");
  },

  async add(subjectId: string, mark: number, title = "فرض") {
    if (mark < 0 || mark > 20) {
      throw new Error("النقطة يجب أن تكون بين 0 و20");
    }

    return supabase.from("grades")
      .insert({
        subject_id: subjectId,
        mark,
        title,
      })
      .select()
      .single();
  },

  async update(id: string, mark: number) {
    if (mark < 0 || mark > 20) {
      throw new Error("النقطة يجب أن تكون بين 0 و20");
    }

    return supabase.from("grades")
      .update({ mark })
      .eq("id", id)
      .select()
      .single();
  },

  async delete(id: string) {
    return supabase.from("grades").delete().eq("id", id);
  },
};

export const studentStudy = {
  async getAll() {
    return supabase.from("study_sessions")
      .select("*")
      .order("created_at", { ascending: false });
  },

  async add(title: string, sessionDate: string, subjectName = "") {
    return supabase.from("study_sessions")
      .insert({
        title,
        session_date: sessionDate,
        subject_name: subjectName || null,
        completed: false,
      })
      .select()
      .single();
  },

  async complete(id: string, completed: boolean) {
    return supabase.from("study_sessions")
      .update({ completed })
      .eq("id", id);
  },

  async delete(id: string) {
    return supabase.from("study_sessions").delete().eq("id", id);
  },
};

export function calculateAverage(
  subjects: StudentSubject[],
  grades: StudentGrade[],
) {
  let total = 0;
  let coefficients = 0;

  for (const subject of subjects) {
    const marks = grades.filter(g => g.subject_id === subject.id);
    if (!marks.length) continue;

    const average =
      marks.reduce((sum, g) => sum + g.mark, 0) / marks.length;

    total += average * subject.coefficient;
    coefficients += subject.coefficient;
  }

  return coefficients ? Number((total / coefficients).toFixed(2)) : 0;
}
