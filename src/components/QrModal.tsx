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
  const [url, setUrl] = useState(`https://www.barbers.com.my/s/${slug}?qr=1#book-now`);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      queueMicrotask(() => {
        setUrl(`${window.location.origin}/s/${slug}?qr=1#book-now`);
      });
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-xl border border-stone-200 bg-white p-6 text-center shadow-xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
          aria-label="Close QR modal"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mx-auto mb-2 inline-flex rounded-md border border-stone-200 bg-stone-50 px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wider text-[#113C2D]">
          Walk-In Counter QR
        </div>
        <h3 className="text-lg font-semibold text-stone-900">{shopName}</h3>
        <p className="mt-1 text-xs text-stone-500">
          Customers scan this code on entry to pick a service, view live barber
          availability, and join the queue.
        </p>

        <div className="mx-auto my-5 inline-block rounded-xl border border-stone-200 bg-white p-4">
          <QRCodeSVG value={url} size={196} level="M" />
        </div>

        <div className="mb-4 flex items-center justify-between gap-2 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-700">
          <span className="truncate font-mono">{url}</span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex shrink-0 items-center gap-1 rounded border border-stone-200 bg-white px-2 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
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
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#113C2D] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0C2C21]"
        >
          <Printer className="h-4 w-4" />
          Print Counter QR Poster
        </button>
      </div>
    </div>
  );
}
