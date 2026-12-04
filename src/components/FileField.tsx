"use client";
import { useRef } from "react";
import { FileText, Paperclip, X } from "lucide-react";
import clsx from "clsx";
import type { Attachment } from "@/lib/types";
import { ACCEPT, MAX_FILE_MB, checkFile, fmtSize, openFile } from "@/lib/files";
import { toast } from "./ui";

/** Input file terpilih (belum disimpan) atau lampiran yang sudah tersimpan */
export function FileField({ file, onChange, invalid }: { file: File | null; onChange: (f: File | null) => void; invalid?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className={clsx("flex items-center gap-2 rounded-md border bg-white px-3 py-2 text-[13px]", invalid ? "border-red-300" : "border-slate-300")}>
      <Paperclip className="h-4 w-4 shrink-0 text-slate-400" />
      {file ? (
        <>
          <span className="min-w-0 flex-1 truncate text-slate-800" title={file.name}>{file.name}</span>
          <span className="shrink-0 text-xs text-slate-400">{fmtSize(file.size)}</span>
          <button type="button" aria-label="Hapus file" className="shrink-0 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" onClick={() => onChange(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </>
      ) : (
        <button type="button" onClick={() => ref.current?.click()} className="flex-1 text-left text-slate-500 hover:text-slate-800">
          Pilih file (PDF/JPG/PNG, maks. {MAX_FILE_MB} MB)
        </button>
      )}
      <input ref={ref} type="file" accept={ACCEPT} className="hidden" onChange={(e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (!f) return;
        const err = checkFile(f);
        if (err) return toast(err, "error");
        onChange(f);
      }} />
    </div>
  );
}

export function AttachmentLink({ a }: { a?: Attachment }) {
  if (!a) return <span className="text-slate-400">Belum diunggah</span>;
  return (
    <button type="button" title={a.name} onClick={async () => { if (!(await openFile(a))) toast("File tidak ditemukan di browser ini", "error"); }}
      className="inline-flex max-w-full items-center gap-1.5 text-left font-medium text-slate-700 underline decoration-slate-300 underline-offset-2 hover:decoration-slate-700">
      <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" />
      <span className="truncate">{a.name}</span>
      <span className="shrink-0 text-xs font-normal text-slate-400">({fmtSize(a.size)})</span>
    </button>
  );
}
