'use client';

import React, { useEffect, useState } from 'react';
import { DeviceMobile, DownloadSimple } from '@phosphor-icons/react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function PwaInstallButton() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(true);
  const [isIos, setIsIos] = useState(false);
  const [showManualGuide, setShowManualGuide] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Register minimal SW so Chrome/Android treats mclubs as installable PWA
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignore SW registration failure
      });
    }

    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as { standalone?: boolean }).standalone);

    if (standalone) {
      setIsInstalled(true);
      return;
    }

    setIsInstalled(false);

    const ua = window.navigator.userAgent.toLowerCase();
    const iosDevice = /iphone|ipad|ipod/.test(ua);
    setIsIos(iosDevice);

    function handleBeforeInstallPrompt(e: Event) {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowManualGuide(false);
    }

    function handleAppInstalled() {
      setDeferredPrompt(null);
      setIsInstalled(true);
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  if (isInstalled) {
    return null;
  }

  async function handleInstallClick() {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null);
        setIsInstalled(true);
      }
      return;
    }
    setShowManualGuide((prev) => !prev);
  }

  return (
    <div style={{ marginBottom: 'var(--sp-200)' }}>
      <div
        className="card-compact"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 'var(--sp-100)',
          flexWrap: 'wrap',
          borderColor: 'rgba(0, 229, 255, 0.38)',
          background:
            'radial-gradient(circle at right center, rgba(0, 229, 255, 0.14), transparent 55%), var(--bg-surface)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="icon-badge-sm icon-badge-accent">
            <DeviceMobile size={18} weight="duotone" aria-hidden="true" />
          </div>
          <div>
            <div className="title-4">Install mclubs Web App</div>
            <div className="caption-5" style={{ color: 'var(--text-secondary)' }}>
              Add to your home screen for one-tap access
            </div>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm button-sm"
          onClick={handleInstallClick}
        >
          <DownloadSimple size={16} weight="bold" aria-hidden="true" />
          Install App
        </button>
      </div>

      {showManualGuide && (
        <div className="alert alert-warn caption-2" style={{ marginTop: 8 }}>
          {isIos ? (
            <>
              On iPhone/iPad: tap the Safari <strong>Share</strong> icon and choose{' '}
              <strong>Add to Home Screen</strong>.
            </>
          ) : (
            <>
              Click the <strong>Install</strong> icon in your browser address bar (or open Browser
              Menu → <strong>Install mclubs</strong>).
            </>
          )}
        </div>
      )}
    </div>
  );
}
