import React, { useState } from 'react';
import { Download, Smartphone, Share, Copy, Check, X, Monitor } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Suppress install UI when already running as an installed standalone PWA
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        return;
      }
      return;
    }
    setShowGuideModal(true);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  return (
    <>
      <button
        onClick={handleClick}
        className="flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-xs transition cursor-pointer whitespace-nowrap shrink-0"
        title={isInstallable ? 'Install Hydrodemand Pro App' : 'Download / Install Mobile App'}
      >
        <Download className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">{isInstallable ? 'Install App' : 'Get App'}</span>
      </button>

      {showGuideModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="Hydrodemand Pro icon"
                  className="w-12 h-12 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs flex-shrink-0"
                />
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Install Hydrodemand Pro
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Add to your phone or desktop for offline field use
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowGuideModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                aria-label="Close install instructions"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isInIframe && (
              <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                <strong>Preview Mode Detected:</strong> Browsers block app installation inside embedded previews. Copy or open the app URL in a full Chrome (Android) or Safari (iOS) tab to install.
              </div>
            )}

            {isIOS ? (
              <div className="p-4 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 space-y-2.5 text-xs text-slate-700 dark:text-slate-200">
                <p className="font-bold text-sky-900 dark:text-sky-200 flex items-center gap-1.5">
                  <Share className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span>iPhone / iPad (Safari)</span>
                </p>
                <ol className="list-decimal list-inside space-y-1.5 leading-relaxed">
                  <li>
                    Open this app directly in <strong>Safari</strong> (outside any embedded preview).
                  </li>
                  <li>
                    Tap the <strong>Share</strong> icon in the Safari toolbar.
                  </li>
                  <li>
                    Scroll down and tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.
                  </li>
                </ol>
              </div>
            ) : (
              <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1.5">
                  <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Android (Chrome / Edge)</span>
                  </p>
                  <p className="leading-relaxed">
                    Open the app URL directly in Chrome (not inside a preview iframe), tap the{' '}
                    <strong>⋮ menu</strong>, and select <strong>Install app</strong> or{' '}
                    <strong>Add to Home screen</strong>.
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1.5">
                  <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Share className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                    <span>iPhone / iPad (Safari)</span>
                  </p>
                  <p className="leading-relaxed">
                    Open in Safari, tap <strong>Share</strong>, and choose{' '}
                    <strong>Add to Home Screen</strong>.
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1.5">
                  <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Monitor className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <span>Desktop (Chrome / Edge)</span>
                  </p>
                  <p className="leading-relaxed">
                    Click the <strong>Install</strong> icon in your browser&apos;s address bar to run Hydrodemand Pro in its own standalone window.
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={handleCopyUrl}
                className="flex-1 py-2.5 px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedUrl ? 'App URL Copied' : 'Copy App URL for Phone'}</span>
              </button>
              <button
                onClick={() => setShowGuideModal(false)}
                className="py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
