"use client";

import { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { X, Printer, Copy, Check } from "lucide-react";

interface QrModalProps {
  open: boolean;
  onClose: () => void;
  shopName: string;
  slug: string;
  logoUrl?: string;
  openHours?: string;
  address?: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function QrModal({
  open,
  onClose,
  shopName,
  slug,
  logoUrl,
  openHours,
  address,
}: QrModalProps) {
  const [url, setUrl] = useState(
    `https://www.barbers.com.my/s/${slug}?qr=1#book-now`
  );
  const [copied, setCopied] = useState(false);
  const qrWrapRef = useRef<HTMLDivElement | null>(null);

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

  const handlePrintPoster = () => {
    const svgEl = qrWrapRef.current?.querySelector("svg");
    if (!svgEl) return;

    const svgClone = svgEl.cloneNode(true) as SVGElement;
    svgClone.setAttribute("width", "260");
    svgClone.setAttribute("height", "260");
    svgClone.setAttribute("style", "display:block;width:260px;height:260px;");

    let qrSvgMarkup = "";
    try {
      qrSvgMarkup = new XMLSerializer().serializeToString(svgClone);
    } catch {
      return;
    }

    let resolvedLogoUrl = "";
    if (logoUrl && logoUrl.trim()) {
      try {
        resolvedLogoUrl = new URL(logoUrl.trim(), window.location.origin).href;
      } catch {
        resolvedLogoUrl = "";
      }
    }

    const safeShopName = escapeHtml(shopName || "Barbershop");
    const safeOpenHours = openHours ? escapeHtml(openHours) : "";
    const safeAddress = address ? escapeHtml(address) : "";
    const safeDisplayPath = escapeHtml(`www.barbers.com.my/s/${slug}`);
    const safeLogoUrl = resolvedLogoUrl ? escapeHtml(resolvedLogoUrl) : "";

    const logoBlock = safeLogoUrl
      ? `<img src="${safeLogoUrl}" alt="${safeShopName}" class="shop-logo-img" />`
      : `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#113C2D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6" r="3"></circle><path d="M8.12 8.12 12 12"></path><path d="M20 4 8.12 15.88"></path><circle cx="6" cy="18" r="3"></circle><path d="M14.8 14.8 20 20"></path></svg>`;

    const posterHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${safeShopName} — Counter QR Poster</title>
<style>
  @page {
    size: A4 portrait;
    margin: 0;
  }
  * {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  html, body {
    margin: 0;
    padding: 0;
    width: 210mm;
    height: 297mm;
    overflow: hidden;
    background: #F7F6F2;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    color: #1C1917;
  }
  .sheet {
    width: 210mm;
    height: 297mm;
    max-height: 297mm;
    overflow: hidden;
    padding: 14mm;
    background: #F7F6F2;
  }
  .poster {
    width: 100%;
    height: 100%;
    border: 1.5px solid #D6D3D1;
    border-radius: 18px;
    background: #FFFFFF;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .header {
    background: #113C2D;
    color: #FFFFFF;
    padding: 26px 28px;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
  }
  .logo-frame {
    width: 68px;
    height: 68px;
    border-radius: 16px;
    background: #FFFFFF;
    padding: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.16);
  }
  .shop-logo-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 12px;
    display: block;
  }
  .shop-name {
    margin: 0;
    font-size: 30px;
    font-weight: 800;
    letter-spacing: -0.02em;
    line-height: 1.15;
  }
  .open-hours {
    margin: 0;
    font-size: 13px;
    font-weight: 500;
    color: #D1FAE5;
    letter-spacing: 0.04em;
  }
  .content {
    flex: 1;
    padding: 28px 30px 22px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-evenly;
    text-align: center;
  }
  .eyebrow {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: #113C2D;
    background: #ECFDF5;
    border: 1px solid #A7F3D0;
    padding: 6px 14px;
    border-radius: 999px;
  }
  .headline {
    margin: 14px 0 6px;
    font-size: 36px;
    font-weight: 800;
    letter-spacing: -0.03em;
    color: #1C1917;
    line-height: 1.12;
  }
  .subline {
    margin: 0;
    font-size: 13px;
    color: #57534E;
    line-height: 1.5;
  }
  .qr-card {
    position: relative;
    margin: 14px 0;
    padding: 26px;
    border-radius: 22px;
    background: #FFFFFF;
    border: 1.5px solid #E7E5E4;
    box-shadow: 0 10px 30px rgba(17, 60, 45, 0.08);
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .corner {
    position: absolute;
    width: 24px;
    height: 24px;
    border-color: #113C2D;
    border-style: solid;
    border-width: 0;
  }
  .corner-tl { top: 10px; left: 10px; border-top-width: 4px; border-left-width: 4px; border-top-left-radius: 10px; }
  .corner-tr { top: 10px; right: 10px; border-top-width: 4px; border-right-width: 4px; border-top-right-radius: 10px; }
  .corner-bl { bottom: 10px; left: 10px; border-bottom-width: 4px; border-left-width: 4px; border-bottom-left-radius: 10px; }
  .corner-br { bottom: 10px; right: 10px; border-bottom-width: 4px; border-right-width: 4px; border-bottom-right-radius: 10px; }
  .steps {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 14px;
    margin-top: 8px;
    padding-top: 18px;
    border-top: 1px solid #E7E5E4;
  }
  .step {
    background: #FAFAF9;
    border: 1px solid #E7E5E4;
    border-radius: 12px;
    padding: 14px 10px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
  }
  .step-num {
    width: 28px;
    height: 28px;
    border-radius: 999px;
    background: #113C2D;
    color: #FFFFFF;
    font-size: 13px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .step-title {
    font-size: 13px;
    font-weight: 700;
    color: #1C1917;
  }
  .step-desc {
    font-size: 11px;
    color: #57534E;
    line-height: 1.35;
  }
  .footer {
    background: #F7F6F2;
    border-top: 1px solid #E7E5E4;
    padding: 18px 28px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 5px;
    text-align: center;
  }
  .address {
    margin: 0;
    font-size: 12px;
    color: #57534E;
  }
  .footer-url {
    font-size: 14px;
    font-weight: 700;
    color: #113C2D;
    letter-spacing: 0.01em;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  }
  .footer-brand {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.08em;
    color: #78716C;
  }
</style>
</head>
<body>
  <div class="sheet">
    <div class="poster">
      <div class="header">
        <div class="logo-frame">${logoBlock}</div>
        <h1 class="shop-name">${safeShopName}</h1>
        ${safeOpenHours ? `<p class="open-hours">${safeOpenHours}</p>` : ""}
      </div>

      <div class="content">
        <div>
          <span class="eyebrow">Walk-In Queue &bull; Self Check-In</span>
          <h2 class="headline">Scan to Join the Queue</h2>
          <p class="subline">Imbas untuk masuk giliran &bull; வரிசையில் சேர ஸ்கேன் செய்க</p>
        </div>

        <div class="qr-card">
          <span class="corner corner-tl"></span>
          <span class="corner corner-tr"></span>
          <span class="corner corner-bl"></span>
          <span class="corner corner-br"></span>
          ${qrSvgMarkup}
        </div>

        <div class="steps">
          <div class="step">
            <div class="step-num">1</div>
            <div class="step-title">Scan QR Code</div>
            <div class="step-desc">Point your phone camera</div>
          </div>
          <div class="step">
            <div class="step-num">2</div>
            <div class="step-title">Pick Service &amp; Barber</div>
            <div class="step-desc">English, BM &amp; Tamil</div>
          </div>
          <div class="step">
            <div class="step-num">3</div>
            <div class="step-title">Track Live Turn</div>
            <div class="step-desc">Real-time queue &amp; ETA</div>
          </div>
        </div>
      </div>

      <div class="footer">
        ${safeAddress ? `<p class="address">${safeAddress}</p>` : ""}
        <div class="footer-url">${safeDisplayPath}</div>
        <div class="footer-brand">POWERED BY WWW.BARBERS.COM.MY</div>
      </div>
    </div>
  </div>
</body>
</html>`;

    const iframe = document.createElement("iframe");
    iframe.setAttribute("aria-hidden", "true");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.style.visibility = "hidden";
    document.body.appendChild(iframe);

    const iframeDoc = iframe.contentDocument;
    const iframeWin = iframe.contentWindow;
    if (!iframeDoc || !iframeWin) {
      iframe.remove();
      return;
    }

    iframeDoc.open();
    iframeDoc.write(posterHtml);
    iframeDoc.close();

    let printed = false;
    let cleanupTimer: number | null = null;
    const removeIframe = () => {
      if (cleanupTimer !== null) {
        window.clearTimeout(cleanupTimer);
        cleanupTimer = null;
      }
      iframe.remove();
    };

    const triggerPrint = () => {
      if (printed) return;
      printed = true;
      iframeWin.addEventListener("afterprint", removeIframe, { once: true });
      cleanupTimer = window.setTimeout(removeIframe, 60_000);
      iframeWin.focus();
      iframeWin.print();
    };

    const img = iframeDoc.querySelector("img");
    if (img && !img.complete) {
      img.addEventListener("load", triggerPrint, { once: true });
      img.addEventListener("error", triggerPrint, { once: true });
      window.setTimeout(triggerPrint, 1_200);
    } else {
      window.setTimeout(triggerPrint, 100);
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

        <div
          ref={qrWrapRef}
          className="mx-auto my-5 inline-block rounded-xl border border-stone-200 bg-white p-4"
        >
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
          onClick={handlePrintPoster}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#113C2D] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0C2C21]"
        >
          <Printer className="h-4 w-4" />
          Print Counter QR Poster (A4)
        </button>
      </div>
    </div>
  );
}
