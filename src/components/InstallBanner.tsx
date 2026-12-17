import React, { useEffect, useState } from "react";
import { Download, Smartphone, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function InstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showIosTip, setShowIosTip] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true;
    if (standalone) {
      setIsInstalled(true);
      return;
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  if (isInstalled || dismissed) return null;

  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);

  async function handleInstall() {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const res = await deferredPrompt.userChoice;
      if (res.outcome === "accepted") {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
      return;
    }
    setShowIosTip((v) => !v);
  }

  return (
    <div className="mb-5 rounded-[24px] border-2 border-[var(--blue)]/25 bg-gradient-to-r from-[#eaf4ff] to-[#eefaf0] p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--blue)] text-white shadow">
            <Smartphone className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-black text-[var(--ink)] sm:text-base">
              Baixe o Funil Matrix 3X no seu Celular ou PC
            </p>
            <p className="text-xs font-bold text-[var(--muted)]">
              Funciona como App instalado, em tela cheia e acesso rápido.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleInstall}
            className="inline-flex items-center gap-2 rounded-2xl bg-[var(--blue)] px-4 py-2.5 text-sm font-black text-white shadow transition hover:bg-[var(--blue-dark)]"
          >
            <Download className="h-4 w-4" />
            {deferredPrompt ? "Instalar App Agora" : "Como Instalar"}
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="rounded-xl p-2 text-[var(--muted)] hover:bg-white/60"
            aria-label="Fechar aviso de instalação"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {showIosTip && (
        <div className="mt-3 rounded-2xl bg-white/90 p-3 text-xs font-bold text-[var(--ink)]">
          {isIos ? (
            <p>
              📱 No <strong>iPhone/iPad (Safari)</strong>: toque no ícone de <strong>Compartilhar</strong> (quadrado com seta para cima) e depois em <strong>“Adicionar à Tela de Início”</strong>.
            </p>
          ) : (
            <p>
              💻 No <strong>Chrome / Edge (Android ou PC)</strong>: clique no menu (⋮) ou no ícone de instalação na barra de endereço e escolha <strong>“Instalar aplicativo”</strong>.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
