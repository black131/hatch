import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrivacyNotice } from "@/components/careers/careers-ui";
import { getCareers } from "@/lib/careers";
import { isPublicAiOn } from "@/lib/ai/public";

type Props = { params: Promise<{ slug: string }> };

export const metadata: Metadata = { title: "Aday Aydınlatma Metni", robots: { index: false } };

export default async function PrivacyPage({ params }: Props) {
  const { slug } = await params;
  const data = await getCareers(slug);
  if (!data) notFound();
  return <PrivacyNotice company={data.company} ai={isPublicAiOn() && !data.company.cvHost} />;
}
