"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Plus } from "lucide-react";
import appConfig from "@/app.config";
import { LanguageToggle } from "@/components/ui/language-toggle";
import { Icon } from "@/components/ui/icon";
import { useLang } from "@/components/i18n/language-provider";
import { useWorkspace } from "@/lib/data/workspace";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { cn } from "@/lib/utils";

export function Topbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { t, lang, ui } = useLang();
  const { openDialog, signOut } = useWorkspace();
  const current =
    appConfig.nav.find((n) => pathname === n.href || pathname.startsWith(n.href + "/")) ??
    appConfig.navGroups.flatMap((g) => g.items).find((n) => pathname === n.href || pathname.startsWith(n.href + "/"));

  async function handleSignOut() {
    await signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/80 backdrop-blur">
      <div className="flex h-14 items-center gap-4 px-5 lg:px-8">
        <span className="font-display text-[15px] font-semibold tracking-tight md:hidden">
          {current ? t(current.label) : appConfig.name}
        </span>

        <div className="ml-auto flex items-center gap-1.5">
          <button
            onClick={() => openDialog({ type: "job" })}
            className="hidden h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-3 text-[13px] font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90 sm:inline-flex"
          >
            <Plus className="h-4 w-4" />
            {lang === "tr" ? "İlan aç" : "Post a role"}
          </button>
          <LanguageToggle className="mr-1" />
          {isSupabaseConfigured && (
            <button
              onClick={handleSignOut}
              aria-label={ui.logout}
              title={ui.logout}
              className="grid h-9 w-9 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <LogOut className="h-[18px] w-[18px]" />
            </button>
          )}
        </div>
      </div>

      {/* Mobile nav — the sidebar is hidden below md. */}
      <nav className="flex gap-1 overflow-x-auto px-3 pb-2 md:hidden">
        {appConfig.nav.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors",
                active ? "bg-primary/10 text-primary" : "text-foreground/70 hover:bg-muted",
              )}
            >
              <Icon name={item.icon} className="h-4 w-4" />
              {t(item.label)}
            </Link>
          );
        })}
        <button
          onClick={() => openDialog({ type: "job" })}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold text-primary sm:hidden"
        >
          <Plus className="h-4 w-4" />
          {lang === "tr" ? "İlan aç" : "Post a role"}
        </button>
      </nav>
    </header>
  );
}
