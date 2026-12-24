import { SettingsClient } from "@/components/app/settings-client";
import { isMailConfigured } from "@/lib/mail/send";
import { isAiConfigured } from "@/lib/ai/screen";

export const dynamic = "force-dynamic";

export default function SettingsPage() {
  return <SettingsClient ai={isAiConfigured()} mail={isMailConfigured()} />;
}
