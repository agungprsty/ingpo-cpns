import { addDay, days, PHASES, phaseStatus, tgl } from "@/lib/cpns";

const R0 = "2026-11-01", R1 = "2027-05-01";
const pos = (d: string) => Math.min(1, Math.max(0, days(R0, d) / days(R0, R1)));
const MONTHS = (() => {
  const out: string[] = [];
  for (let d = new Date(R0); d < new Date(R1); d.setUTCMonth(d.getUTCMonth() + 1)) out.push(d.toISOString().slice(0, 10));
  return out;
})();
const v = (o: Record<string, number>) => o as React.CSSProperties;

/** Roadmap berskala waktu (desktop) / stepper vertikal (mobile). `today` = YYYY-MM-DD WIB. */
export function Roadmap({ today }: { today: string }) {
  const inRange = today >= R0 && today < R1;
  return (
    <>
      <div className="road reveal">
        <div className="road-axis" aria-hidden="true">
          {MONTHS.map((m) => <span key={m} style={{ left: `${pos(m) * 100}%` }}>{tgl(m, { month: "short" })}</span>)}
        </div>
        <div className="road-grid" aria-hidden="true">
          {MONTHS.slice(1).map((m) => <i key={m} style={{ left: `${pos(m) * 100}%` }} />)}
        </div>
        <ol className="road-list">
          {PHASES.map((p, i) => {
            const [cls, text] = phaseStatus(p, today);
            return (
              <li key={p.key} className={`phase ${cls}`}>
                <div className="phase-info"><p className="phase-name">{p.name}</p><p className="phase-date">{p.date}</p><p className="phase-status">{text}</p></div>
                <div className="phase-track" aria-hidden="true">
                  <span className="phase-bar" style={v({ "--s": pos(p.start), "--e": pos(addDay(p.end)), "--i": i })} />
                  {p.endMax && <span className="phase-bar maybe" style={v({ "--s": pos(addDay(p.end)), "--e": pos(addDay(p.endMax)), "--i": i })} />}
                </div>
              </li>
            );
          })}
        </ol>
        {inRange && <div className="road-today" aria-hidden="true" style={v({ "--t": pos(today) })}><span>Hari ini, {tgl(today, { day: "numeric", month: "short" })}</span></div>}
      </div>
      <p className="road-legend" aria-hidden="true"><span><i className="l-done" />Selesai</span><span><i className="l-now" />Sedang berjalan</span><span><i />Akan datang</span><span><i className="l-maybe" />Tanggal belum pasti</span></p>
    </>
  );
}

export function MiniRoad({ today }: { today: string }) {
  const label = { now: "Sedang berjalan", done: "Selesai" } as Record<string, string>;
  return (
    <ol className="mini-road" aria-label="Tahap seleksi CASN 2026">
      {PHASES.map((p) => {
        const [cls] = phaseStatus(p, today);
        return <li key={p.key} className={cls}><b>{p.short}</b><span>{label[cls] ?? p.date}</span></li>;
      })}
    </ol>
  );
}
