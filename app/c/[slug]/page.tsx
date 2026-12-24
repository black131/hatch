import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CareersHome } from "@/components/careers/careers-ui";
import { getCareers } from "@/lib/careers";
import { splitAbout } from "@/lib/contact-line";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ kaynak?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await getCareers(slug);
  if (!data) return { title: "Kariyer" };
  const title = `${data.company.name} · Kariyer`;
  const description = splitAbout(data.company.about).text.slice(0, 200) || `${data.company.name} açık pozisyonları`;
  return { title, description, openGraph: { title, description, type: "website" } };
}

export default async function CareersPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { kaynak } = await searchParams;
  const data = await getCareers(slug);
  if (!data) notFound();
  // Keep the channel tag when the visitor clicks through to a role.
  const query = kaynak ? `?kaynak=${encodeURIComponent(kaynak)}` : "";
  return <CareersHome company={data.company} jobs={data.jobs} query={query} />;
}
