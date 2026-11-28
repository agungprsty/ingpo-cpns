import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getOptions } from "@/lib/data";
import { formasiUrl } from "@/lib/url";

// Rute lama per instansi: diarahkan ke pencarian berfilter instansi agar tautan lama tidak rusak.
export default function Page({ params }: PageProps<"/instansi/[slug]">) {
  return <Suspense fallback={null}>{params.then(({ slug }) => <Go slug={slug} />)}</Suspense>;
}

async function Go({ slug }: { slug: string }): Promise<React.ReactNode> {
  await connection();
  const hit = (await getOptions()).instansi.find((i) => i.slug === slug);
  if (!hit) notFound();
  redirect(formasiUrl({ instansi: hit.value })); // melempar; tidak pernah mengembalikan
}
