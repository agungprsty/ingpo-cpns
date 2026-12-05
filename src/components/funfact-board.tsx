"use client";

import Link from "next/link";
import { useState } from "react";

export type FunFactDetail = {
  label: string;
  note: string;
};

export type FunFactItem = {
  id: string;
  category: "umum" | "instansi";
  tag: string;
  stat: string;
  title: string;
  desc: string;
  details?: FunFactDetail[];
  instansi?: string;
  href?: string;
  cta?: string;
  skUrl?: string;
  skLabel?: string;
};

type Props = {
  facts: FunFactItem[];
  instansiList: string[];
};

// Daftar ringkas fun fact: fokus pada poin inti, tampilkan 8 dulu agar ponsel tidak terlalu panjang.
const INITIAL_SHOW = 8;

export function FunFactBoard({ facts, instansiList }: Props) {
  const [tab, setTab] = useState<"semua" | "umum" | "instansi">("semua");
  const [selectedInstansi, setSelectedInstansi] = useState("");
  const [showAll, setShowAll] = useState(false);

  const visible = facts.filter((f) => {
    if (tab === "umum" && f.category !== "umum") return false;
    if (tab === "instansi" && f.category !== "instansi") return false;
    if (tab === "instansi" && selectedInstansi && f.instansi !== selectedInstansi) return false;
    return true;
  });
  const shown = showAll ? visible : visible.slice(0, INITIAL_SHOW);
  const more = visible.length - shown.length;

  return (
    <div>
      <div className="funfact-controls">
        <div className="funfact-tabs" role="tablist" aria-label="Kategori fun fact">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "semua"}
            className={`tab-btn${tab === "semua" ? " active" : ""}`}
            onClick={() => { setTab("semua"); setSelectedInstansi(""); setShowAll(false); }}
          >
            Semua
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "umum"}
            className={`tab-btn${tab === "umum" ? " active" : ""}`}
            onClick={() => { setTab("umum"); setSelectedInstansi(""); setShowAll(false); }}
          >
            Umum
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "instansi"}
            className={`tab-btn${tab === "instansi" ? " active" : ""}`}
            onClick={() => { setTab("instansi"); setShowAll(false); }}
          >
            Per instansi
          </button>
        </div>

        {tab === "instansi" && (
          <div className="funfact-select">
            <label className="vh" htmlFor="ff-instansi">Pilih instansi</label>
            <select
              id="ff-instansi"
              className="input"
              value={selectedInstansi}
              onChange={(e) => { setSelectedInstansi(e.target.value); setShowAll(false); }}
            >
              <option value="">Semua instansi</option>
              {instansiList.map((ins) => (
                <option key={ins} value={ins}>{ins}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      <ol className="ff-list">
        {shown.map((item) => (
          <li key={item.id} className="ff-row">
            <div className="ff-aside">
              <span className="funfact-tag">{item.tag}</span>
              <p className="ff-stat num">{item.stat}</p>
            </div>
            <div className="ff-main">
              <h3>{item.title}</h3>
              <p className="ff-desc">{item.desc}</p>
              {item.details && item.details.length > 0 && (
                <details className="ff-details">
                  <summary>Lihat daftar {item.details.length} instansi</summary>
                  <ul className="ff-breakdown">
                    {item.details.map((d) => (
                      <li key={d.label}>
                        <b>{d.label}</b>
                        <span>{d.note}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
              {(item.skUrl || (item.href && item.cta)) && (
                <div className="ff-links">
                  {item.skUrl && (
                    <a href={item.skUrl} target="_blank" rel="noopener noreferrer" className="text-link">
                      {item.skLabel ?? "Buka pengumuman resmi"}
                    </a>
                  )}
                  {item.href && item.cta && (
                    <Link href={item.href} className="text-link ff-muted-link">
                      {item.cta}
                    </Link>
                  )}
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
      {more > 0 && (
        <div className="more-rows">
          <button type="button" className="btn btn-secondary" onClick={() => setShowAll(true)}>
            Tampilkan {more} fakta lainnya
          </button>
        </div>
      )}
    </div>
  );
}
