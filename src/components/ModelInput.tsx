"use client";
import { useId } from "react";
import { Input } from "./ui";
import { modelsFor } from "@/lib/unitModels";

/** Input merk / spesifikasi dengan saran dari daftar merk sesuai tipe unit (tetap bisa diketik bebas) */
export function ModelInput({ type, value, onChange, placeholder }: { type: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  const id = useId();
  const list = modelsFor(type);
  return (
    <>
      <Input value={value} list={list.length ? id : undefined} placeholder={placeholder ?? (list.length ? `Pilih / ketik (${list.length} pilihan)` : "mis. Toyota Hiace")} onChange={(e) => onChange(e.target.value)} />
      {list.length > 0 && <datalist id={id}>{list.map((m) => <option key={m} value={m} />)}</datalist>}
    </>
  );
}
