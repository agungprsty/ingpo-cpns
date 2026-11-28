import Link from "next/link";
import { jenisLabel } from "@/lib/cpns";
import type { ListRow } from "@/lib/data";
import { formatGaji, formatNumber, formatUsia, sameText } from "@/lib/format";

export function FormasiRow({ r, i = 0 }: { r: ListRow; i?: number }) {
  const gaji = formatGaji(r.penghasilanMin, r.penghasilanMax);
  const usia = formatUsia(r.usiaMin, r.usiaMax);
  return (
    <li className="row" style={{ ["--i" as string]: i }}>
      <Link href={`/formasi/${r.id}`}>
        <div>
          <h3>{r.namaJabatan}</h3>
          <p className="meta">{r.instansi}</p>
          {!sameText(r.lokasiFormasi, r.instansi) && <p className="meta">{r.lokasiFormasi}</p>}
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
