"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { TURNSTILE_SCRIPT_URL, turnstileSiteKey } from "@/lib/turnstile";

interface TurnstileOptions {
  sitekey: string;
  theme?: "light" | "dark" | "auto";
  size?: "normal" | "compact" | "flexible";
  appearance?: "always" | "execute" | "interaction-only";
  callback?: (token: string) => void;
  "error-callback"?: (code: string) => boolean | void;
  "expired-callback"?: () => void;
  "timeout-callback"?: () => void;
  "before-interactive-callback"?: () => void;
  "after-interactive-callback"?: () => void;
}

interface TurnstileApi {
  render(container: HTMLElement, options: TurnstileOptions): string | undefined;
  reset(widgetId?: string): void;
  remove(widgetId?: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

/** Read at build time; unset outside production means Cloudflare's always-pass test widget. */
const SITE_KEY = turnstileSiteKey(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);

/** How long a submit waits for the widget before giving up. */
const TOKEN_WAIT_MS = 20_000;
/** Extra time once a visible challenge is waiting on the visitor. */
const CHALLENGE_WAIT_MS = 120_000;

let loader: Promise<TurnstileApi> | null = null;

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  loader ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `${TURNSTILE_SCRIPT_URL}?render=explicit`;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("Turnstile did not initialise")));
    script.onerror = () => {
      loader = null;
      reject(new Error("Turnstile script failed to load"));
    };
    document.head.append(script);
  });
  return loader;
}

export interface TurnstileHandle {
  /** The current token, or the next one the widget produces. Rejects when the widget failed. */
  token(): Promise<string>;
  /** Tokens are single use, so the form resets after every attempt. */
  reset(): void;
}

/**
 * The Cloudflare Turnstile widget. It starts when the form mounts, so the token is usually ready
 * by the time the visitor presses Submit. The slot takes no space until Cloudflare asks for an
 * interaction, then the challenge shows here and collapses again once it is done.
 */
export function Turnstile({ ref }: { ref: Ref<TurnstileHandle> }) {
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);
  const token = useRef<string | null>(null);
  const failed = useRef<Error | null>(null);
  const waiting = useRef<Array<{ resolve: (t: string) => void; reject: (e: Error) => void }>>([]);
  const [challenge, setChallenge] = useState(false);
  const challengeOpen = useRef(false);

  function settle(result: string | Error) {
    for (const p of waiting.current.splice(0)) {
      if (typeof result === "string") p.resolve(result);
      else p.reject(result);
    }
  }

  useEffect(() => {
    const el = container.current;
    if (!el) return;
    let cancelled = false;
    let api: TurnstileApi | undefined;
    const showChallenge = (open: boolean) => {
      challengeOpen.current = open;
      setChallenge(open);
    };
    loadTurnstile()
      .then((turnstile) => {
        if (cancelled) return;
        api = turnstile;
        widgetId.current = turnstile.render(el, {
          sitekey: SITE_KEY,
          theme: "auto",
          size: "flexible",
          appearance: "interaction-only",
          callback: (t) => {
            token.current = t;
            failed.current = null;
            settle(t);
          },
          "before-interactive-callback": () => showChallenge(true),
          "after-interactive-callback": () => showChallenge(false),
          "expired-callback": () => {
            token.current = null;
          },
          "timeout-callback": () => {
            token.current = null;
          },
          "error-callback": () => {
            token.current = null;
            failed.current = new Error("Turnstile reported an error");
            settle(failed.current);
            return true;
          },
        });
      })
      .catch((err: Error) => {
        if (cancelled) return;
        failed.current = err;
        settle(err);
      });
    return () => {
      cancelled = true;
      if (api && widgetId.current) api.remove(widgetId.current);
      widgetId.current = undefined;
      token.current = null;
    };
  }, []);

  useImperativeHandle(ref, () => ({
    token() {
      if (token.current) return Promise.resolve(token.current);
      if (failed.current) return Promise.reject(failed.current);
      return new Promise<string>((resolve, reject) => {
        let timer = 0;
        let extended = false;
        const giveUp = () => {
          if (challengeOpen.current && !extended) {
            extended = true;
            timer = window.setTimeout(giveUp, CHALLENGE_WAIT_MS);
            return;
          }
          waiting.current = waiting.current.filter((p) => p !== wrapped);
          reject(new Error("Timed out waiting for Turnstile"));
        };
        timer = window.setTimeout(giveUp, TOKEN_WAIT_MS);
        const wrapped = {
          resolve: (t: string) => {
            window.clearTimeout(timer);
            resolve(t);
          },
          reject: (e: Error) => {
            window.clearTimeout(timer);
            reject(e);
          },
        };
        waiting.current.push(wrapped);
      });
    },
    reset() {
      token.current = null;
      failed.current = null;
      challengeOpen.current = false;
      setChallenge(false);
      if (widgetId.current) window.turnstile?.reset(widgetId.current);
    },
  }));

  return (
    <div
      ref={container}
      role="group"
      aria-label="Verification check"
      style={challenge ? undefined : { display: "none" }}
    />
  );
}
