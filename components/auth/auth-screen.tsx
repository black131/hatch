"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import appConfig from "@/app.config";
import { useLang } from "@/components/i18n/language-provider";
import { Logo } from "@/components/ui/logo";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { LanguageToggle } from "@/components/ui/language-toggle";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";
import { safeNext } from "@/lib/safe-next";
import { LEGAL, LEGAL_LINKS } from "@/lib/legal";

/**
 * Login / signup. With Supabase keys in .env.local this does real email +
 * password auth; without keys it falls back to the DEMO BYPASS (submitting just
 * drops you into the live demo dashboard).
 */
const AUTH_ERRORS: Record<string, { tr: string; en: string }> = {
  user_already_exists: { tr: "Bu e-postayla zaten bir hesap var. Giriş yapmayı dene.", en: "There is already an account with this email. Try signing in." },
  email_exists: { tr: "Bu e-postayla zaten bir hesap var. Giriş yapmayı dene.", en: "There is already an account with this email. Try signing in." },
  weak_password: { tr: "Şifre çok zayıf. En az 6 karakterli, tahmin edilmesi zor bir şifre seç.", en: "That password is too weak. Use at least 6 characters that are hard to guess." },
  email_address_invalid: { tr: "Geçerli bir e-posta adresi yaz.", en: "Enter a valid email address." },
  over_request_rate_limit: { tr: "Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar dene.", en: "Too many attempts. Try again in a few minutes." },
  over_email_send_rate_limit: { tr: "Şu an çok fazla onay e-postası gönderildi. Biraz sonra tekrar dene.", en: "Too many confirmation emails right now. Try again shortly." },
  signup_disabled: { tr: "Yeni kayıtlar şu an kapalı.", en: "New sign-ups are closed right now." },
};
const authMessage = (code: string | undefined, lang: "tr" | "en") => (code ? AUTH_ERRORS[code]?.[lang] : undefined);

export function AuthScreen({ mode }: { mode: "login" | "signup" }) {
  const { ui, t, lang } = useLang();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    searchParams.get("error") === "confirm" ? ui.authConfirmFailed : searchParams.get("error") === "oauth" ? ui.authOAuthFailed : null,
  );
  const [notice, setNotice] = useState<string | null>(null);

  const next = searchParams.get("next");
  const target = safeNext(next);
  const callbackUrl = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(target)}`;

  function enter(e?: React.FormEvent) {
    e?.preventDefault();
    setLoading(true);
    setTimeout(() => router.push("/dashboard"), 450);
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    if (!isSupabaseConfigured) return enter(e);
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);

    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const supabase = createClient();

    if (isLogin) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setError(error.code === "email_not_confirmed" ? ui.authNotConfirmed : error.code === "invalid_credentials" ? ui.authInvalid : authMessage(error.code, lang) || ui.authGeneric);
        setLoading(false);
        return;
      }
      router.replace(target);
      router.refresh();
      return;
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: String(form.get("name") ?? "").trim(),
          legal_version: LEGAL.version,
          terms_accepted_at: new Date().toISOString(),
          kvkk_notice_read_at: new Date().toISOString(),
        },
        emailRedirectTo: callbackUrl(),
      },
    });
    setLoading(false);
    if (error) {
      setError(authMessage(error.code, lang) || ui.authGeneric);
      return;
    }
    if (data.session) {
      router.replace(target);
      router.refresh();
      return;
    }
    setNotice(ui.checkEmail);
  }
  const isLogin = mode === "login";
  const stats = appConfig.marketing.stats.slice(0, 3);

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* Left — brand panel */}
      <section
        className="relative hidden flex-col justify-between overflow-hidden p-12 text-white lg:flex"
        style={{ backgroundImage: "var(--grad-brand)" }}
      >
        <span className="pointer-events-none absolute -right-16 -top-20 h-80 w-80 rounded-full bg-white/15 blur-3xl" />
        <span className="pointer-events-none absolute -bottom-16 -left-10 h-64 w-64 rounded-full bg-black/15 blur-3xl" />

        <Link href="/" className="relative">
          <Logo onDark />
        </Link>

        <div className="relative max-w-md">
          <p className="text-xs uppercase tracking-[0.22em] text-white/70">
            {t(appConfig.marketing.badge)}
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold leading-tight">
            {t(appConfig.tagline)}
          </h1>
          <p className="mt-5 text-[15px] leading-relaxed text-white/85">{isSupabaseConfigured ? ui.authBlurbLive : ui.authBlurb}</p>

          <div className="mt-8 grid grid-cols-3 gap-3">
            {stats.map((s) => (
              <div key={s.value} className="rounded-2xl bg-white/10 p-3 backdrop-blur-sm">
                <p className="font-display text-2xl font-semibold tabular-nums">{s.value}</p>
                <p className="mt-0.5 text-[11px] text-white/75">{t(s.label)}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-white/65">
          © {appConfig.name} · {appConfig.domain}
        </p>
      </section>

      {/* Right — form */}
      <section className="relative flex flex-col items-center justify-center px-6 py-12">
        <div className="absolute right-5 top-5">
          <LanguageToggle />
        </div>

        <div className="w-full max-w-sm space-y-7">
          <Link href="/" className="inline-flex lg:hidden">
            <Logo />
          </Link>

          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">
              {appConfig.name}
            </p>
            <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight">
              {isLogin ? ui.welcomeBack : ui.createAccount}
            </h2>
          </div>

          <form onSubmit={submit} className="space-y-4">
            {!isLogin && (
              <div className="space-y-1.5">
                <Label htmlFor="name">{ui.fullName}</Label>
                <Input id="name" name="name" placeholder={lang === "tr" ? "Adın Soyadın" : "Jane Doe"} />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="email">{ui.email}</Label>
              <Input id="email" name="email" type="email" placeholder={lang === "tr" ? "ad@sirketiniz.com" : "you@company.com"} required={isSupabaseConfigured} autoComplete="email" defaultValue={isSupabaseConfigured ? undefined : "demo@demo.app"} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">{ui.password}</Label>
              <Input id="password" name="password" type="password" placeholder={isSupabaseConfigured && !isLogin ? ui.passwordHint : "••••••••"} required={isSupabaseConfigured} minLength={isSupabaseConfigured ? 6 : undefined} autoComplete={isLogin ? "current-password" : "new-password"} defaultValue={isSupabaseConfigured ? undefined : "demodemo"} />
            </div>
            {!isLogin && isSupabaseConfigured && (
              <div className="space-y-2.5 text-[13px] leading-relaxed text-foreground/80">
                <label className="flex items-start gap-2.5">
                  <input type="checkbox" name="kvkk" required className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-primary)]" />
                  <span>
                    {lang === "tr" ? (
                      <><a href="/kvkk" target="_blank" className="font-medium text-primary underline underline-offset-2">KVKK Aydınlatma Metni</a>&apos;ni okudum. Verilerimin yurt dışındaki sunucularda saklandığı konusunda bilgilendirildim.</>
                    ) : (
                      <>I have read the <a href="/kvkk" target="_blank" className="font-medium text-primary underline underline-offset-2">KVKK privacy notice</a> (in Turkish) and understand that my data is stored on servers outside Türkiye.</>
                    )}
                  </span>
                </label>
                <label className="flex items-start gap-2.5">
                  <input type="checkbox" name="terms" required className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-primary)]" />
                  <span>
                    {lang === "tr" ? (
                      <><a href="/kosullar" target="_blank" className="font-medium text-primary underline underline-offset-2">Kullanım Koşulları</a>&apos;nı kabul ediyorum.</>
                    ) : (
                      <>I accept the <a href="/kosullar" target="_blank" className="font-medium text-primary underline underline-offset-2">Terms of Use</a>.</>
                    )}
                  </span>
                </label>
              </div>
            )}
            <Button type="submit" disabled={loading} className="w-full gap-2">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {isLogin ? ui.signIn : ui.getStarted}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </Button>
          </form>

          {error && (
            <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-center text-sm text-red-600 dark:text-red-400">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-center text-sm text-emerald-700 dark:text-emerald-400">
              {notice}
            </p>
          )}

          {!isSupabaseConfigured && (
          <>
          <button
            onClick={enter}
            className="w-full rounded-lg border border-dashed border-border py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:border-primary hover:text-primary cursor-pointer"
          >
            {ui.continueDemo} →
          </button>

          <p className="rounded-lg bg-muted px-3 py-2 text-center text-xs text-muted-foreground">
            {ui.demoNote}
          </p>
          </>
          )}

          <p className="text-center text-sm text-muted-foreground">
            {isLogin ? ui.noAccount : ui.haveAccount}{" "}
            <Link
              href={isLogin ? "/signup" : "/login"}
              className="font-medium text-primary hover:underline underline-offset-4"
            >
              {isLogin ? ui.getStarted : ui.signIn}
            </Link>
          </p>
          <nav aria-label={lang === "tr" ? "Yasal metinler" : "Legal"} className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
            {LEGAL_LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="hover:text-foreground">{l[lang]}</Link>
            ))}
          </nav>
        </div>
      </section>
    </div>
  );
}
