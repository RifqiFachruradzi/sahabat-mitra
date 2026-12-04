"use client";
import { Briefcase } from "lucide-react";
import { DataTable, PageHeader } from "@/components/ui";
import { MissingEntity } from "@/components/AccountStatus";
import { useStore } from "@/lib/store";
import { useMyVendor } from "@/lib/portal";
import { useStaggerIn } from "@/lib/anim";
import { fmtDate, fmtIDR } from "@/lib/format";

export default function VendorJobs() {
  const ref = useStaggerIn<HTMLDivElement>();
  const me = useMyVendor();
  const { otherCosts, contracts } = useStore();
  if (!me) return <MissingEntity what="vendor" />;
  const jobs = otherCosts.filter((o) => o.vendorId === me.id).reverse();
  return (
    <div ref={ref}>
      <PageHeader icon={Briefcase} title="Pekerjaan & Biaya" description="Pekerjaan / biaya yang dicatat perusahaan atas nama vendor Anda" />
      <DataTable rows={jobs} search={(o) => `${o.no} ${o.category} ${o.description}`} empty="Belum ada pekerjaan yang ditugaskan" showFooter
        columns={[
          { key: "no", header: "No.", render: (o) => <span className="font-mono text-xs">{o.no}</span> },
          { key: "d", header: "Tanggal", render: (o) => fmtDate(o.date) },
          { key: "k", header: "Ref. Kontrak", render: (o) => <span className="font-mono text-xs">{contracts.find((k) => k.id === o.contractId)?.no ?? "-"}</span> },
          { key: "c", header: "Pekerjaan", render: (o) => <div><div className="font-medium">{o.category}</div><div className="text-xs text-slate-500">{o.description}</div></div> },
          { key: "a", header: "Nilai", align: "right", render: (o) => fmtIDR(o.amount), footer: fmtIDR(jobs.reduce((s, o) => s + o.amount, 0)) },
        ]} />
    </div>
  );
}
