"use client";

import { useEffect } from "react";
import Link from "next/link";

/** What /api/me/entitlements says about PDF export and share links for a song. */
export interface Entitlements {
  signedIn: boolean;
  pdfExport: boolean;
  sharing: boolean;
  /** Songs the free plan still covers. null = no limit. */
  pdfLeft: number | null;
  sharesLeft: number | null;
  pdfLimit: number | null;
  shareLimit: number | null;
  /** A free account's PDF says where it was made. */
  branded: boolean;
}
export const NO_ENTITLEMENTS: Entitlements = {
  signedIn: false, pdfExport: false, sharing: false, pdfLeft: 0, sharesLeft: 0, pdfLimit: 0, shareLimit: 0, branded: true,
};

/** Shown when PDF or Share is pressed and the plan does not cover it. */
export default function UpgradePrompt({ feature, allowed, onClose }: {
  feature: "pdf" | "share";
  allowed: Entitlements | null;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm px-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" className="bg-white font-sans rounded-2xl shadow-2xl p-6 w-full max-w-sm text-center" onClick={(e) => e.stopPropagation()}>
        <div className="w-12 h-12 rounded-xl bg-paper-deep flex items-center justify-center mx-auto mb-4">
          <svg className="w-6 h-6 text-ink" fill="currentColor" viewBox="0 0 24 24"><path d="M12 1a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2h-1V6a5 5 0 0 0-5-5Zm3 8H9V6a3 3 0 0 1 6 0v3Z"/></svg>
        </div>
        {(() => {
          const pdf = feature === "pdf";
          const limit = (pdf ? allowed?.pdfLimit : allowed?.shareLimit) ?? 0;
          const songs = `${limit} song${limit === 1 ? "" : "s"}`;
          // No account yet: the free one already covers this.
          if (!allowed?.signedIn && limit > 0) {
            return (
              <>
                <h2 className="text-lg font-bold text-ink mb-1.5">
                  {pdf ? "Export this chart as a PDF" : "Share this chart with your band"}
                </h2>
                <p className="text-sm text-stone-600 leading-relaxed mb-5">
                  A free account {pdf ? `exports ${songs} as a PDF` : `shares ${songs} by link`}, and
                  keeps your songs safe on every device. It takes a few seconds.
                </p>
                <Link
                  href="/login"
                  className="block w-full bg-ink text-paper hover:bg-stone-700 text-sm font-semibold py-3 rounded-lg transition-colors"
                >
                  Create a free account →
                </Link>
              </>
            );
          }
          return (
            <>
              <h2 className="text-lg font-bold text-ink mb-1.5">
                {limit > 0
                  ? pdf ? "You've used your free PDF export" : "You've used your free share links"
                  : pdf ? "PDF export is a Pro feature" : "Sharing is a Pro feature"}
              </h2>
              <p className="text-sm text-stone-600 leading-relaxed mb-5">
                {limit > 0 && <>The free plan covers {songs}. </>}
                Go Pro to export and share any song, and add unlimited songs. Try it free for 7 days — you won&apos;t be charged today.
              </p>
              <Link
                href="/pricing"
                className="block w-full bg-ink text-paper hover:bg-stone-700 text-sm font-semibold py-3 rounded-lg transition-colors"
              >
                Start 7-day free trial →
              </Link>
            </>
          );
        })()}
        <button onClick={onClose} className="mt-3 text-sm text-stone-600 hover:text-ink transition-colors">
          Maybe later
        </button>
      </div>
    </div>
  );
}
