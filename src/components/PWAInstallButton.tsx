import React, { useState } from 'react';
import { CheckCircle2, Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'panel';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isNativeApp, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState<'ios' | 'android' | null>(null);

  if (variant === 'compact') {
    if (isInstalled) return null;

    if (isInstallable) {
      return (
        <button
          type="button"
          onClick={install}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3 text-xs font-semibold text-[var(--accent)] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          Install App
        </button>
      );
    }

    if (isIOS) {
      return (
        <>
          <button
            type="button"
            onClick={() => setShowGuide('ios')}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 text-xs font-medium text-[var(--text)] hover:border-[var(--border-strong)] whitespace-nowrap shrink-0"
          >
            <Smartphone className="h-3.5 w-3.5" />
            Install
          </button>
          {showGuide === 'ios' && (
            <InstallGuideModal mode="ios" onClose={() => setShowGuide(null)} />
          )}
        </>
      );
    }

    return null;
  }

  // Panel variant for SettingsView
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-sm font-medium text-[var(--text)]">
            {isInstalled
              ? isNativeApp
                ? 'Running as Android app'
                : 'Installed on this device'
              : 'Install Gyro on your phone'}
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            {isInstalled
              ? 'Full-screen standalone mode is active with offline local storage.'
              : isAndroid
              ? 'Add Gyro to your Android home screen for full-screen, offline workouts.'
              : 'Install directly in Chrome on Android or package the included Capacitor project as an APK.'}
          </p>
        </div>

        {isInstalled ? (
          <span className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[var(--ok-soft)] px-3.5 text-xs font-semibold text-[var(--ok)] whitespace-nowrap shrink-0">
            <CheckCircle2 className="h-4 w-4" />
            Installed
          </span>
        ) : isInstallable ? (
          <button
            type="button"
            onClick={install}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4" />
            Install App
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowGuide(isIOS ? 'ios' : 'android')}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 text-xs font-medium text-[var(--text)] hover:border-[var(--border-strong)] whitespace-nowrap shrink-0"
          >
            <Smartphone className="h-4 w-4" />
            {isIOS ? 'iPhone install steps' : 'Android install steps'}
          </button>
        )}
      </div>

      {showGuide && <InstallGuideModal mode={showGuide} onClose={() => setShowGuide(null)} />}
    </div>
  );
};

interface InstallGuideModalProps {
  mode: 'ios' | 'android';
  onClose: () => void;
}

const InstallGuideModal: React.FC<InstallGuideModalProps> = ({ mode, onClose }) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-labelledby="install-guide-title"
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    onClick={onClose}
  >
    <div
      className="w-full max-w-sm rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl space-y-4 animate-gyro-enter"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 id="install-guide-title" className="font-display text-lg font-semibold text-[var(--text)]">
          {mode === 'ios' ? 'Install on iPhone / iPad' : 'Install on Android'}
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close install guide"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-subtle)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {mode === 'ios' ? (
        <ol className="space-y-2.5 text-xs leading-relaxed text-[var(--text-muted)] list-decimal pl-4">
          <li>Open Gyro in Safari on your iPhone or iPad.</li>
          <li>
            Tap the <span className="font-semibold text-[var(--text)]">Share</span> icon in the browser toolbar.
          </li>
          <li>
            Scroll down and tap{' '}
            <span className="font-semibold text-[var(--text)]">Add to Home Screen</span>.
          </li>
        </ol>
      ) : (
        <ol className="space-y-2.5 text-xs leading-relaxed text-[var(--text-muted)] list-decimal pl-4">
          <li>Open Gyro in Chrome on your Android phone.</li>
          <li>
            Tap the <span className="font-semibold text-[var(--text)]">three-dot menu</span> in the top right corner.
          </li>
          <li>
            Tap <span className="font-semibold text-[var(--text)]">Install app</span> or{' '}
            <span className="font-semibold text-[var(--text)]">Add to Home screen</span> for full-screen launch and offline workouts.
          </li>
        </ol>
      )}

      <button
        type="button"
        onClick={onClose}
        className="w-full min-h-[42px] rounded-xl bg-[var(--surface-2)] text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-3)] transition-colors"
      >
        Got it
      </button>
    </div>
  </div>
);
