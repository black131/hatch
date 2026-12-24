"use client";

import Link from "next/link";
import appConfig from "@/app.config";
import { LEGAL_LINKS } from "@/lib/legal";
import { Logo } from "@/components/ui/logo";
import { Button } from "@/components/ui/button";
import { LanguageToggle } from "@/components/ui/language-toggle";
import { useLang } from "@/components/i18n/language-provider";

export default function MarketingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { ui, lang } = useLang();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center px-4 sm:px-5">
          <Link href="/">
            <Logo />
          </Link>
          <nav className="ml-auto hidden items-center gap-7 text-sm font-medium text-muted-foreground md:flex">
            <Link href="/#features" className="hover:text-foreground transition-colors">{ui.features}</Link>
            <Link href="/#how" className="hover:text-foreground transition-colors">{ui.howItWorks}</Link>
            <Link href="/#pricing" className="hover:text-foreground transition-colors">{ui.pricing}</Link>
            <Link href="/#faq" className="hover:text-foreground transition-colors">{ui.faq}</Link>
          </nav>
          <div className="ml-auto flex items-center gap-1 sm:gap-2 md:ml-7">
            <LanguageToggle className="sm:mr-1" />
            <Link href="/login">
              <Button variant="ghost" size="sm" className="px-2 sm:px-3">{ui.signIn}</Button>
            </Link>
            <Link href="/signup">
              <Button size="sm">{ui.getStarted}</Button>
            </Link>
          </div>
        </div>
      </header>

      <div className="flex-1">{children}</div>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-10 sm:flex-row sm:items-center">
          <Logo />
          <nav aria-label={lang === "tr" ? "Yasal metinler" : "Legal"} className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground sm:ml-auto">
            {LEGAL_LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="hover:text-foreground">{l[lang]}</Link>
            ))}
          </nav>
          <p className="text-sm text-muted-foreground">
            © {appConfig.name} · {appConfig.domain}
          </p>
        </div>
      </footer>
    </div>
  );
}
