"use client";

import { useEffect, useState } from "react";
import { Download, PlusSquare, Share, X } from "lucide-react";
import { BRAND_CONFIG } from "@/lib/brand-config";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
  prompt(): Promise<void>;
}

const DISMISS_STORAGE_KEY = "mp-pwa-install-dismissed-at";
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 dias

function isDismissedRecently(): boolean {
  try {
    const raw = localStorage.getItem(DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    if (!Number.isFinite(ts)) return false;
    return Date.now() - ts < DISMISS_COOLDOWN_MS;
  } catch {
    return false;
  }
}

function markDismissed(): void {
  try {
    localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
  } catch {
    // Ignora falhas de storage em modo privado restrito
  }
}

function isRunningStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const matchMediaStandalone = window.matchMedia("(display-mode: standalone)").matches;
  const iosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return matchMediaStandalone || iosStandalone;
}

function isIOSSafari(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) &&
    !(window as Window & { MSStream?: unknown }).MSStream;
  const isWebKit = /WebKit/i.test(ua);
  const isOtherIOSBrowser = /CriOS|FxiOS|OPiOS|EdgiOS/i.test(ua);
  return isIOS && isWebKit && !isOtherIOSBrowser;
}

export function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showIOSHint, setShowIOSHint] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .then((registration) => registration.update().catch(() => undefined))
        .catch(() => {
          // Falha silenciosa quando sem suporte ou ambiente não-HTTPS
        });
    }

    if (isRunningStandalone() || isDismissedRecently()) {
      return;
    }

    if (isIOSSafari()) {
      const timer = window.setTimeout(() => setShowIOSHint(true), 2500);
      return () => window.clearTimeout(timer);
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      if (!isDismissedRecently()) {
        setDeferredPrompt(event as BeforeInstallPromptEvent);
      }
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setShowIOSHint(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  if (!deferredPrompt && !showIOSHint) {
    return null;
  }

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    setIsInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "dismissed") {
        markDismissed();
      }
      setDeferredPrompt(null);
    } finally {
      setIsInstalling(false);
    }
  };

  const handleDismiss = () => {
    markDismissed();
    setDeferredPrompt(null);
    setShowIOSHint(false);
  };

  return (
    <aside
      role="dialog"
      aria-label={`Instalar aplicativo ${BRAND_CONFIG.name}`}
      className="fixed bottom-4 inset-x-3 sm:inset-x-auto sm:right-4 sm:w-[348px] z-50 bg-zinc-950 border border-zinc-800 p-4 shadow-2xl"
      style={{ borderTopWidth: "2px", borderTopColor: BRAND_CONFIG.accentHex }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src="/icons/icon-192x192.png"
            alt={BRAND_CONFIG.name}
            width={40}
            height={40}
            className="w-10 h-10 border border-zinc-800 shrink-0"
          />
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 leading-tight">
              ACESSO DIRETO
            </p>
            <h3 className="text-sm font-bold uppercase tracking-wide text-zinc-100 leading-snug truncate">
              INSTALAR {BRAND_CONFIG.name}
            </h3>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Fechar aviso de instalação"
          className="p-1 text-zinc-500 hover:text-zinc-100 transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {deferredPrompt ? (
        <>
          <p className="mt-2.5 text-xs text-zinc-300 leading-snug">
            Instale o {BRAND_CONFIG.name} na tela inicial para abrir em janela dedicada, sem a barra do navegador.
          </p>
          <div className="mt-3.5 flex items-center gap-2">
            <button
              type="button"
              onClick={handleInstallClick}
              disabled={isInstalling}
              className="flex-1 inline-flex items-center justify-center gap-2 h-9 px-3 text-xs font-bold uppercase tracking-wider text-white transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
              style={{ backgroundColor: BRAND_CONFIG.accentHex }}
            >
              <Download className="w-3.5 h-3.5" />
              {isInstalling ? "INSTALANDO..." : "INSTALAR APP"}
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              className="h-9 px-3 text-xs font-bold uppercase tracking-wider text-zinc-400 hover:text-zinc-100 border border-zinc-800 hover:border-zinc-700 transition-colors cursor-pointer"
            >
              DEPOIS
            </button>
          </div>
        </>
      ) : (
        <div className="mt-2.5 space-y-2">
          <p className="text-xs text-zinc-300 leading-snug">
            Para instalar no iPhone ou iPad, siga estes dois passos no Safari:
          </p>
          <div className="flex flex-col gap-1.5 text-[11px] text-zinc-400 pt-0.5">
            <span className="inline-flex items-center gap-2">
              <Share
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: BRAND_CONFIG.accentHex }}
              />
              1. Toque em Compartilhar na barra do Safari
            </span>
            <span className="inline-flex items-center gap-2">
              <PlusSquare
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: BRAND_CONFIG.accentHex }}
              />
              2. Selecione &quot;Adicionar à Tela de Início&quot;
            </span>
          </div>
        </div>
      )}
    </aside>
  );
}
