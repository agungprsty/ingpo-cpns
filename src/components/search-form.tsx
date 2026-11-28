import type { SearchParams } from "@/lib/data";

type Options = {
  pendidikan: string[];
  lokasi: string[];
  pengadaan: string[];
  jenis: string[];
  instansi: { nama: string; slug: string }[];
};

// Form GET biasa: tanpa JS di klien, hasilnya URL yang bisa dibagikan & diindeks.
export function SearchForm({ options, values = {}, action = "/formasi" }: { options: Options; values?: SearchParams; action?: string }) {
  return (
    <form action={action} method="get" className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-6">
      <label className="sm:col-span-4">
        <span className="mb-1 block text-xs font-medium text-muted">Jurusan / pendidikan</span>
        <input name="pendidikan" list="dl-pendidikan" defaultValue={values.pendidikan} placeholder="mis. S-1 AKUNTANSI" className="field" autoComplete="off" />
        <datalist id="dl-pendidikan">
          {options.pendidikan.map((p) => <option key={p} value={p} />)}
        </datalist>
      </label>
      <label className="sm:col-span-2">
        <span className="mb-1 block text-xs font-medium text-muted">Umur saya</span>
        <input name="umur" type="number" min={15} max={70} inputMode="numeric" defaultValue={values.umur} placeholder="mis. 25" className="field" />
      </label>
      <label className="sm:col-span-3">
        <span className="mb-1 block text-xs font-medium text-muted">Kata kunci</span>
        <input name="q" type="search" defaultValue={values.q} placeholder="jabatan, instansi, lokasi…" className="field" />
      </label>
      <Select name="instansi" label="Instansi" value={values.instansi} className="sm:col-span-3"
        items={options.instansi.map((i) => [i.slug, i.nama])} />
      <Select name="lokasi" label="Lokasi" value={values.lokasi} className="sm:col-span-2" items={options.lokasi.map((v) => [v, v])} />
      <Select name="pengadaan" label="Jenis pengadaan" value={values.pengadaan} className="sm:col-span-2" items={options.pengadaan.map((v) => [v, v])} />
      <Select name="jenis" label="Jenis formasi" value={values.jenis} className="sm:col-span-2" items={options.jenis.map((v) => [v, v])} />
      <div className="flex gap-2 sm:col-span-6">
        <button className="rounded-lg bg-accent px-5 py-2 text-sm font-semibold text-white dark:text-slate-900">Cari formasi</button>
        <a href={action} className="rounded-lg px-3 py-2 text-sm text-muted hover:text-foreground">Reset</a>
      </div>
    </form>
  );
}

function Select({ name, label, value, items, className }: { name: string; label: string; value?: string; items: [string, string][]; className?: string }) {
  return (
    <label className={className}>
      <span className="mb-1 block text-xs font-medium text-muted">{label}</span>
      <select name={name} defaultValue={value ?? ""} className="field">
        <option value="">Semua</option>
        {items.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </label>
  );
}
