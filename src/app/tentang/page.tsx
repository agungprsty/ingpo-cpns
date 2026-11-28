import type { Metadata } from "next";
import { SSCASN_URL } from "@/lib/format";

export const metadata: Metadata = { title: "Tentang & Sumber Data" };

export default function Page() {
  return (
    <article className="prose-sm max-w-2xl space-y-4 text-sm leading-relaxed">
      <h1 className="text-2xl font-bold">Tentang ingpo-cpns</h1>
      <p>
        ingpo-cpns membantu pencari kerja menemukan formasi CPNS dan PPPK yang sesuai dengan jurusan, lokasi, dan
        umurnya, lebih cepat daripada menelusuri satu per satu.
      </p>
      <h2 className="text-lg font-semibold">Sumber data</h2>
      <p>
        Data formasi diambil otomatis dari daftar formasi publik di{" "}
        <a href={SSCASN_URL} className="text-accent underline" target="_blank" rel="noopener">SSCASN BKN</a>{" "}
        sekitar tiap 30 menit. Informasi penerimaan calon pegawai merupakan informasi publik yang wajib diumumkan
        badan publik. Kami tidak mengumpulkan maupun menampilkan data pribadi pelamar.
      </p>
      <h2 className="text-lg font-semibold">Penting</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>Situs ini <strong>bukan situs resmi</strong> BKN, KemenPANRB, atau instansi mana pun.</li>
        <li>Selalu cocokkan dengan SSCASN dan pengumuman resmi instansi sebelum mendaftar.</li>
        <li>Pendaftaran CASN <strong>gratis</strong> dan hanya melalui SSCASN. Waspadai pihak yang meminta biaya.</li>
      </ul>
      <h2 className="text-lg font-semibold">Bot kami</h2>
      <p>
        Pengambilan data memakai User-Agent <code>ingpo-cpns-bot</code> dengan frekuensi rendah. Jika Anda pengelola
        sumber data dan keberatan, hubungi kami dan kami akan menyesuaikan.
      </p>
    </article>
  );
}
