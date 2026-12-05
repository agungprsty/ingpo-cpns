"use client";

import Link from "next/link";
import { useState, type KeyboardEvent } from "react";
import { formatNumber } from "@/lib/format";
import { formatRatio } from "@/lib/pelamar";
import { formasiUrl } from "@/lib/url";

export type CompeteRow = {
  nama: string;
  pelamar: number;
  kursi: number;
  submit: number;
  ratio: number;
};

type Props = {
  ketat: CompeteRow[];
  longgar: CompeteRow[];
};

function CompeteList({ rows, variant }: { rows: CompeteRow[]; variant: "hot" | "cool" }) {
  const maxRatio = Math.max(...rows.map((r) => r.ratio), 1);
  return (
    <ol className="compete-list">
      {rows.map((o) => (
        <li key={o.nama}>
          <Link href={formasiUrl({ instansi: o.nama })}>
            <span className="cmp-top">
              <span className="cmp-name">{o.nama}</span>
              <span className={`cmp-ratio num ${variant === "hot" ? "lvl-sangat-ketat" : "lvl-longgar"}`}>
                {formatRatio(o.ratio)}
              </span>
            </span>
            <span className="cmp-nums">
              <span>{formatNumber(o.pelamar)} pelamar</span>
              <span>{formatNumber(o.kursi)} kursi</span>
            </span>
            <span className="cmp-bar" aria-hidden="true">
              <i
                className={variant === "hot" ? "is-hot" : "is-cool"}
                style={{ ["--w" as string]: `${Math.max(variant === "hot" ? 6 : 10, (o.ratio / maxRatio) * 100)}%` }}
              />
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

// Ponsel (<900px): tab switch ringkas agar hanya 5 baris tampil sekaligus tanpa scroll panjang.
// Desktop (>=900px): tab disembunyikan CSS dan kedua kolom tampil berdampingan.
export function CompeteBoard({ ketat, longgar }: Props) {
  const [tab, setTab] = useState<"ketat" | "longgar">("ketat");

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      setTab((cur) => (cur === "ketat" ? "longgar" : "ketat"));
    }
  };

  return (
    <div className="compete-board">
      <div className="compete-tabs" role="tablist" aria-label="Pilih daftar persaingan" onKeyDown={onKeyDown}>
        <button
          type="button"
          role="tab"
          id="tab-ketat"
          aria-selected={tab === "ketat"}
          aria-controls="panel-ketat"
          className={tab === "ketat" ? "active" : ""}
          onClick={() => setTab("ketat")}
        >
          Paling ketat
        </button>
        <button
          type="button"
          role="tab"
          id="tab-longgar"
          aria-selected={tab === "longgar"}
          aria-controls="panel-longgar"
          className={tab === "longgar" ? "active" : ""}
          onClick={() => setTab("longgar")}
        >
          Paling longgar
        </button>
      </div>

      <div className="compete-grid" data-tab={tab}>
        <div
          id="panel-ketat"
          role="tabpanel"
          aria-labelledby="tab-ketat"
          className="compete-col compete-col-ketat reveal"
        >
          <h3>Paling ketat saat ini</h3>
          <CompeteList rows={ketat} variant="hot" />
        </div>

        <div
          id="panel-longgar"
          role="tabpanel"
          aria-labelledby="tab-longgar"
          className="compete-col compete-col-longgar reveal"
          style={{ ["--i" as string]: 1 }}
        >
          <h3>Paling longgar saat ini</h3>
          <CompeteList rows={longgar} variant="cool" />
        </div>
      </div>
    </div>
  );
}
