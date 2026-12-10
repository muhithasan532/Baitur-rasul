"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, Printer, Trash2 } from "lucide-react";
import { addApplicationNote, deleteApplication, setApplicationStatus } from "@/app/admin/actions";
import { useI18n } from "@/components/I18nProvider";
import { DatePicker } from "@/components/DatePicker";
import { APPLICATION_STATUSES } from "@/server/permissions";
import { Card, area, btn, btnDanger, btnGhost, inp } from "./ui";
import { Msg, useRun } from "./bits";

export function ApplicationActions({ id, status, interview, canManage }: { id: number; status: string; interview: { date: string; time: string }; canManage: boolean }) {
  const router = useRouter();
  const { dict, locale, dateSettings } = useI18n();
  const [st, setSt] = useState(status);
  const [iv, setIv] = useState(interview.date ? interview : { date: "", time: "10:00" });
  const [note, setNote] = useState("");
  const s = useRun();
  const n = useRun();
  const labels = { day: "Day", month: "Month", year: "Year" };
  if (!canManage) return null;
  return (
    <div className="space-y-4">
      <Card title={dict.admin.status}>
        <div className="space-y-3">
          <select className={inp} value={st} onChange={(e) => setSt(e.target.value)} aria-label={dict.admin.status}>
            {APPLICATION_STATUSES.map((x) => <option key={x} value={x}>{dict.admin.appStatus[x]}</option>)}
          </select>
          {st === "interview_scheduled" && (
            <div className="space-y-2">
              <DatePicker value={iv.date} onChange={(d) => setIv({ ...iv, date: d })} locale={locale} settings={dateSettings} minYear={new Date().getFullYear() - 1} maxYear={new Date().getFullYear() + 3} labels={labels} />
              <input type="time" className={inp} value={iv.time} onChange={(e) => setIv({ ...iv, time: e.target.value })} dir="ltr" aria-label="Time" />
            </div>
          )}
          <Msg msg={s.msg} />
          <div className="flex flex-wrap gap-2">
            <button className={btn} disabled={s.pending} onClick={() => s.run(() => setApplicationStatus(id, st, iv), dict.admin.saved, () => router.refresh())}>{dict.admin.save}</button>
            {status !== "archived" && (
              <button className={btnGhost} disabled={s.pending} onClick={() => s.run(() => setApplicationStatus(id, "archived"), dict.admin.saved, () => router.push("/admin/applications"))}>
                <Archive className="size-4" /> {dict.admin.archive}
              </button>
            )}
          </div>
        </div>
      </Card>
      <Card title={dict.admin.notes}>
        <textarea rows={3} className={area} value={note} onChange={(e) => setNote(e.target.value)} placeholder={dict.admin.addNote} />
        <div className="mt-2 space-y-2">
          <Msg msg={n.msg} />
          <button className={btn} disabled={n.pending || !note.trim()} onClick={() => n.run(() => addApplicationNote(id, note), dict.admin.saved, () => { setNote(""); router.refresh(); })}>{dict.admin.addNote}</button>
        </div>
      </Card>
      <div className="flex flex-wrap gap-2">
        <a className={btnGhost} href={`/admin/applications/${id}/print`} target="_blank" rel="noopener noreferrer"><Printer className="size-4" /> {dict.admin.print}</a>
        <button className={btnDanger} onClick={() => confirm(dict.admin.confirmDelete) && s.run(() => deleteApplication(id), "Deleted", () => router.push("/admin/applications"))}>
          <Trash2 className="size-4" /> {dict.admin.delete}
        </button>
      </div>
    </div>
  );
}

export function PrintButton({ label }: { label: string }) {
  return (
    <button onClick={() => window.print()} className={`${btn} no-print`}>
      <Printer className="size-4" /> {label}
    </button>
  );
}
