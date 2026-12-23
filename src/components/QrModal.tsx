"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { X, Printer, Copy, Check } from "lucide-react";

interface QrModalProps {
  open: boolean;
  onClose: () => void;
  shopName: string;
  slug: string;
}

export function QrModal({ open, onClose, shopName, slug }: QrModalProps) {
  const [url, setUrl] = useState(`http://localhost:3005/s/${slug}`);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setUrl(`${window.location.origin}/s/${slug}`);
    }
  }, [slug]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-2xl border border-white/15 bg-zinc-900 p-6 text-center shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
          aria-label="Close QR modal"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mx-auto mb-2 inline-flex rounded-full bg-amber-400/15 px-3 py-1 text-xs font-medium text-amber-300">
          Walk-In Counter QR
        </div>
        <h3 className="text-xl font-bold text-white">{shopName}</h3>
        <p className="mt-1 text-sm text-zinc-400">
          Customers scan this code on entry to pick a service, see live barber
          availability, and join the queue.
        </p>

        <div className="mx-auto my-6 inline-block rounded-2xl bg-white p-4 shadow-lg">
          <QRCodeSVG value={url} size={200} level="M" />
        </div>

        <div className="mb-5 flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-zinc-300">
          <span className="truncate font-mono">{url}</span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex shrink-0 items-center gap-1 rounded-md bg-white/10 px-2 py-1 text-xs font-medium text-white hover:bg-white/20"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy
              </>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-amber-300"
        >
          <Printer className="h-4 w-4" />
          Print Counter QR Poster
        </button>
      </div>
    </div>
  );
}
