"use client";
import type { Attachment } from "./types";
import { todayISO, uid } from "./format";

/**
 * Penyimpanan lampiran di IndexedDB browser (bukan localStorage, agar tidak melebihi kuota).
 * Untuk produksi, ganti dengan object storage di server (mis. Supabase Storage / S3).
 */
const DB = "arms-files";
const STORE = "files";
export const MAX_FILE_MB = 2;
export const ACCEPT = "application/pdf,image/jpeg,image/png";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const r = run(db.transaction(STORE, mode).objectStore(STORE));
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

/** Validasi tipe & ukuran; mengembalikan pesan error atau null */
export function checkFile(f: File): string | null {
  if (!ACCEPT.split(",").includes(f.type)) return "Format file harus PDF, JPG atau PNG";
  if (f.size > MAX_FILE_MB * 1024 * 1024) return `Ukuran file maksimal ${MAX_FILE_MB} MB`;
  return null;
}

export async function saveFile(f: File): Promise<Attachment> {
  const id = uid();
  await tx("readwrite", (s) => s.put(f, id));
  return { id, name: f.name, type: f.type, size: f.size, uploadedAt: todayISO() };
}

export async function openFile(a: Attachment) {
  const blob = await tx<Blob | undefined>("readonly", (s) => s.get(a.id));
  if (!blob) return false;
  const url = URL.createObjectURL(blob);
  const win = window.open(url, "_blank");
  if (!win) {
    // popup diblokir: unduh file
    const link = document.createElement("a");
    link.href = url;
    link.download = a.name;
    link.click();
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}

export async function deleteFile(id: string) {
  await tx("readwrite", (s) => s.delete(id));
}

export const fmtSize = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
