import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JobAd } from "@/components/careers/careers-ui";
import { getCareersJob, sourceFromParam } from "@/lib/careers";
import { isPublicAiOn } from "@/lib/ai/public";

type Props = { params: Promise<{ slug: string; jobId: string }>; searchParams: Promise<{ kaynak?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, jobId } = await params;
  const data = await getCareersJob(slug, jobId);
  if (!data) return { title: "İlan bulunamadı" };
  // These show up as the link preview on LinkedIn, WhatsApp, etc.
  const title = `${data.job.title} · ${data.company.name}`;
  const location = data.job.location?.tr || data.job.location?.en || "";
  const description = (data.job.description || `${data.company.name} ${data.job.title} pozisyonu için başvurular açık.`).slice(0, 200);
  return {
    title,
    description: location ? `${location} · ${description}` : description,
    openGraph: { title, description, type: "website", siteName: data.company.name },
  };
}

export default async function JobPage({ params, searchParams }: Props) {
  const { slug, jobId } = await params;
  const { kaynak } = await searchParams;
  const data = await getCareersJob(slug, jobId);
  if (!data) notFound();
  const query = kaynak ? `?kaynak=${encodeURIComponent(kaynak)}` : "";
  return <JobAd company={data.company} job={data.job} source={sourceFromParam(kaynak)} query={query} ai={isPublicAiOn() && !data.company.cvHost} />;
}
