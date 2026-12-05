import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getStats } from "@/lib/data";
import { formatSnapshot } from "@/lib/format";
import { SubscribeForm } from "./forms";

async function Snapshot() {
  await connection();
  const { updatedAt } = await getStats();
  return updatedAt ? <>, diambil {formatSnapshot(updatedAt)}</> : null;
}

const OFFICIAL = [
  ["https://sscasn.bkn.go.id/", "SSCASN BKN"],
  ["https://sscasn.bkn.go.id/daftar-formasi/", "Daftar formasi SSCASN"],
  ["https://helpdesk-sscasn.bkn.go.id", "Helpdesk SSCASN"],
  ["https://www.bkn.go.id", "Badan Kepegawaian Negara"],
  ["https://www.menpan.go.id", "KemenPANRB"],
];
const PAGES = [["/", "Beranda"], ["/formasi", "Formasi"], ["/instansi", "Instansi"], ["/bantu-pilih", "Bantu Pilih formasi"], ["/jadwal", "Jadwal seleksi"], ["/skd", "SKD dan kalkulator"], ["/home", "Ruang belajar"], ["/funfact", "Fun fact CPNS"], ["/tentang", "Tentang dan sumber data"], ["/privasi", "Kebijakan privasi"], ["/kontak", "Kontak"]];

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <SubscribeForm id="sub-foot" />
        <div className="foot-grid">
          <div>
            <p className="foot-brand">antiCPNS</p>
            <p className="foot-about">Membantu pelamar menemukan formasi CPNS 2026 yang cocok dengan jurusan dan umurnya, dari data publik SSCASN.</p>
            <div className="disclaimer" role="note" aria-labelledby="disclaimer-title">
              <h2 id="disclaimer-title">Bukan situs resmi</h2>
              <p>antiCPNS tidak berafiliasi dengan BKN, KemenPANRB, maupun instansi mana pun. Informasi di sini bisa berbeda dari pengumuman resmi, jadi selalu cocokkan dengan SSCASN sebelum mendaftar. Pendaftaran CPNS gratis dan hanya melalui SSCASN.</p>
            </div>
          </div>
          <nav aria-labelledby="foot-official">
            <h2 className="foot-h" id="foot-official">Situs resmi</h2>
            <ul className="foot-links">{OFFICIAL.map(([href, label]) => <li key={href}><a href={href} target="_blank" rel="noopener">{label}</a></li>)}</ul>
          </nav>
          <nav aria-labelledby="foot-page">
            <h2 className="foot-h" id="foot-page">Halaman</h2>
            <ul className="foot-links">{PAGES.map(([href, label]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
          </nav>
        </div>
        <div className="foot-bottom">
          <p>Data formasi dari SSCASN<Suspense fallback={null}><Snapshot /></Suspense>.</p>
          <p>© 2026 antiCPNS. Dikembangkan oleh <a href="https://bantubuat.web.id" target="_blank" rel="noopener">bantubuat.web.id</a></p>
        </div>
      </div>
    </footer>
  );
}
