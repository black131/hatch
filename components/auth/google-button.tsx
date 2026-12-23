"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

/**
 * Google's own "Sign in with Google" button (Google Identity Services). The
 * sign-in happens in Google's popup and hands back an ID token, which we give
 * to Supabase via signInWithIdToken — so Google's consent screen names this
 * site's domain instead of the Supabase project URL.
 */

interface GsiResponse {
  credential: string;
}

interface GoogleAccountsId {
  initialize(config: {
    client_id: string;
    callback: (response: GsiResponse) => void;
    nonce?: string;
    context?: "signin" | "signup" | "use";
    ux_mode?: "popup" | "redirect";
    use_fedcm_for_prompt?: boolean;
  }): void;
  renderButton(parent: HTMLElement, options: Record<string, unknown>): void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleAccountsId } };
  }
}

/** Google gets the SHA-256 of the nonce; Supabase gets the raw value to compare. */
async function makeNonce() {
  const raw = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  const hashed = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  return { raw, hashed };
}

export function GoogleSignInButton({
  clientId,
  lang,
  mode,
  onCredential,
}: {
  clientId: string;
  lang: string;
  mode: "login" | "signup";
  onCredential: (idToken: string, nonce: string) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const handler = useRef(onCredential);
  const [scriptReady, setScriptReady] = useState(false);

  useEffect(() => {
    handler.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!scriptReady) return;
    let cancelled = false;
    makeNonce().then(({ raw, hashed }) => {
      const el = container.current;
      if (cancelled || !el || !window.google) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        nonce: hashed,
        context: mode === "signup" ? "signup" : "signin",
        ux_mode: "popup",
        callback: (response) => handler.current(response.credential, raw),
      });
      el.innerHTML = "";
      window.google.accounts.id.renderButton(el, {
        type: "standard",
        theme: "outline",
        size: "large",
        shape: "rectangular",
        text: mode === "signup" ? "signup_with" : "continue_with",
        logo_alignment: "center",
        width: Math.min(400, el.offsetWidth || 384),
        locale: lang,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [scriptReady, clientId, lang, mode]);

  return (
    <>
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" onReady={() => setScriptReady(true)} />
      <div ref={container} className="flex min-h-[44px] w-full justify-center" />
    </>
  );
}
