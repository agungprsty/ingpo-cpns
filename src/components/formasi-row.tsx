import Link from "next/link";
import { jenisLabel } from "@/lib/cpns";
import type { ListRow } from "@/lib/data";
import { formatGaji, formatNumber, formatUsia, sameText } from "@/lib/format";

function splitLokasi(raw: string, instansi: string) {
  const parts = raw.split("|").map((s) => s.trim()).filter(Boolean);
  const withoutIns = parts.length > 1 && sameText(parts[0], instansi) ? parts.slice(1) : parts;
  const full = withoutIns.join(", ");
  // Dahulukan segmen unit paling spesifik agar tidak terpotong elipsis di layar ponsel.
  const short = withoutIns.length > 1 ? withoutIns.slice(-2).reverse().join(", ") : full;
  return { full, short };
}

export function FormasiRow({ r, i = 0 }: { r: ListRow; i?: number }) {
  const gaji = formatGaji(r.penghasilanMin, r.penghasilanMax);
  const usia = formatUsia(r.usiaMin, r.usiaMax);
  const hasLoc = !sameText(r.lokasiFormasi, r.instansi);
  const loc = hasLoc ? splitLokasi(r.lokasiFormasi, r.instansi) : null;
  return (
    <li className="row" style={{ ["--i" as string]: i }}>
      <Link href={`/formasi/${r.id}`}>
        <div>
          <h3>{r.namaJabatan}</h3>
          <p className="meta">{r.instansi}</p>
          {loc && <p className="meta">{loc.full}</p>}
          {loc && <p className="loc-short">{loc.short}</p>}
          <p className="tags">
            {r.jenisFormasi !== "UMUM" && <span className="lt">{jenisLabel(r.jenisFormasi)}</span>}
            {gaji && <span>{gaji}<span className="wide-only"> per bulan</span></span>}
            {usia && <span>Usia {usia}</span>}
          </p>
        </div>
        <div className="k"><span className="num">{formatNumber(r.jumlah)}</span><small>kursi</small></div>
      </Link>
    </li>
  );
}
