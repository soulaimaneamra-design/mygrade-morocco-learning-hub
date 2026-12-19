import { useEffect, useState } from "react";
import { Edit3, Filter, Plus, Trash2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface NoteRow {
  id: string;
  title: string;
  content: string;
  subject: string;
  created_at?: string;
  updated_at?: string;
}

type NoteQuery = {
  select: (columns: string) => NoteQuery;
  order: (column: string, options: { ascending: boolean }) => Promise<{ data: NoteRow[] | null; error: Error | null }>;
  eq: (column: string, value: string) => NoteQuery;
  insert: (row: Record<string, unknown>) => { select: (columns: string) => { single: () => Promise<{ data: NoteRow | null; error: Error | null }> } };
  update: (row: Record<string, unknown>) => { eq: (column: string, value: string) => { select: (columns: string) => { single: () => Promise<{ data: NoteRow | null; error: Error | null }> } } };
  delete: () => { eq: (column: string, value: string) => Promise<{ error: Error | null }> };
};

const LOCAL_KEY = "mygrade-digital-notes";

function readLocalNotes(): NoteRow[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(LOCAL_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function DigitalNotebook() {
  const [notes, setNotes] = useState<NoteRow[]>([]);
  const [signedIn, setSignedIn] = useState(false);
  const [subjectFilter, setSubjectFilter] = useState("الكل");
  const [editing, setEditing] = useState<NoteRow | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const noteTable = () => (supabase.from as unknown as (table: string) => NoteQuery)("notes");

  const load = async () => {
    setLoading(true);
    setError(null);
    const { data: { user } } = await supabase.auth.getUser();
    setSignedIn(Boolean(user));
    if (!user) {
      setNotes(readLocalNotes());
      setLoading(false);
      return;
    }
    const { data, error: loadError } = await noteTable()
      .select("*")
      .order("updated_at", { ascending: false });
    if (loadError) {
      setError("تعذّر تحميل الملاحظات من الخادم");
      setNotes([]);
    } else {
      setNotes((data ?? []).map((row) => ({
        ...row,
        subject: row.subject ?? (row as unknown as { subject_name?: string }).subject_name ?? "",
      })));
    }
    setLoading(false);
  };

  useEffect(() => { void load(); }, []);

  const saveLocal = (next: NoteRow[]) => {
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
    setNotes(next);
  };

  const openEditor = (note?: NoteRow) => {
    setEditing(note ?? null);
    setEditorOpen(true);
    setTitle(note?.title ?? "");
    setSubject(note?.subject ?? "");
    setContent(note?.content ?? "");
  };

  const save = async () => {
    if (!title.trim() || !content.trim()) return;
    setError(null);
    if (!signedIn) {
      const nextNote: NoteRow = {
        id: editing?.id ?? crypto.randomUUID(),
        title: title.trim(),
        subject: subject.trim() || "عام",
        content: content.trim(),
        updated_at: new Date().toISOString(),
      };
      const next = editing
        ? notes.map((note) => note.id === editing.id ? nextNote : note)
        : [nextNote, ...notes];
      saveLocal(next);
      setEditorOpen(false);
      setEditing(null);
      return;
    }
    const payload = { title: title.trim(), subject: subject.trim() || "عام", content: content.trim() };
    const result = editing
      ? await noteTable().update(payload).eq("id", editing.id).select("*").single()
      : await noteTable().insert(payload).select("*").single();
    if (result.error) {
      setError("تعذّر حفظ الملاحظة. تحقق من أعمدة جدول notes.");
      return;
    }
    await load();
    setEditorOpen(false);
    setEditing(null);
  };

  const removeNote = async (note: NoteRow) => {
    if (!signedIn) {
      saveLocal(notes.filter((item) => item.id !== note.id));
      return;
    }
    const { error: deleteError } = await noteTable().delete().eq("id", note.id);
    if (deleteError) setError("تعذّر حذف الملاحظة");
    else await load();
  };

  const subjects = ["الكل", ...Array.from(new Set(notes.map((note) => note.subject).filter(Boolean)))];
  const visible = subjectFilter === "الكل" ? notes : notes.filter((note) => note.subject === subjectFilter);

  return (
    <div className="space-y-4">
      {!signedIn ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
          ملاحظاتك محفوظة على هذا الجهاز. سجّل الدخول لمزامنتها.
        </div>
      ) : null}
      <div className="flex gap-2">
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border bg-card px-3">
          <Filter className="size-4 text-muted-foreground" />
          <select value={subjectFilter} onChange={(event) => setSubjectFilter(event.target.value)} className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none">
            {subjects.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <button type="button" onClick={() => openEditor()} className="grid size-11 place-items-center rounded-xl bg-primary text-primary-foreground"><Plus className="size-5" /></button>
      </div>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      {loading ? <p className="py-8 text-center text-sm text-muted-foreground">جارٍ التحميل…</p> : null}
      <div className="space-y-3">
        {visible.map((note) => (
          <article key={note.id} className="rounded-2xl border bg-card p-4 shadow-soft">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold">{note.title}</h3>
                <span className="mt-1 inline-block rounded-full bg-primary-soft px-2 py-1 text-xs text-primary">{note.subject || "عام"}</span>
              </div>
              <div className="flex gap-1">
                <button type="button" onClick={() => openEditor(note)} aria-label="تعديل" className="grid size-9 place-items-center rounded-full hover:bg-muted"><Edit3 className="size-4" /></button>
                <button type="button" onClick={() => removeNote(note)} aria-label="حذف" className="grid size-9 place-items-center rounded-full text-destructive hover:bg-destructive/10"><Trash2 className="size-4" /></button>
              </div>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-muted-foreground">{note.content}</p>
          </article>
        ))}
        {!loading && visible.length === 0 ? <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">لا توجد ملاحظات بعد.</p> : null}
      </div>
      {editorOpen ? (
        <div className="fixed inset-0 z-50 grid items-end bg-foreground/50 p-3 backdrop-blur-sm sm:place-items-center" role="dialog" aria-modal="true" aria-label="ملاحظة" onClick={() => setEditorOpen(false)}>
          <div className="w-full max-w-md space-y-3 rounded-3xl bg-card p-4" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between"><h2 className="font-semibold">{editing ? "تعديل الملاحظة" : "ملاحظة جديدة"}</h2><button type="button" onClick={() => setEditorOpen(false)} className="grid size-9 place-items-center rounded-full hover:bg-muted"><X className="size-5" /></button></div>
            <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="عنوان الملاحظة" className="h-11 w-full rounded-xl border bg-background px-3" />
            <input value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="المادة" className="h-11 w-full rounded-xl border bg-background px-3" />
            <textarea value={content} onChange={(event) => setContent(event.target.value)} placeholder="اكتب ملخصك أو ملاحظتك…" rows={8} className="w-full resize-none rounded-xl border bg-background p-3" />
            <button type="button" onClick={save} className="h-12 w-full rounded-xl bg-primary font-semibold text-primary-foreground">حفظ الملاحظة</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
