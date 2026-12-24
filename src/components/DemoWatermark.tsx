"use client";

import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { resetDemoSandbox } from "@/lib/demoSandbox";

const WATERMARK_SVG = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='380' height='220' viewBox='0 0 380 220'%3E%3Cg transform='rotate(-24 190 110)'%3E%3Ctext x='190' y='118' text-anchor='middle' font-family='system-ui, -apple-system, sans-serif' font-size='18' font-weight='700' letter-spacing='2' fill='%23113C2D' fill-opacity='0.075'%3EDEMO %E2%80%A2 www.barbers.com.my%3C/text%3E%3C/g%3E%3C/svg%3E")`;

export function DemoWatermark({ showReset = false }: { showReset?: boolean }) {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-40 select-none print:hidden"
        style={{
          backgroundImage: WATERMARK_SVG,
          backgroundRepeat: "repeat",
        }}
      />
      <div className="fixed bottom-3 right-3 z-50 flex items-center gap-2 rounded-full border border-[#113C2D]/20 bg-white/95 px-3.5 py-1.5 text-[11px] font-semibold text-[#113C2D] shadow-md backdrop-blur-xs print:hidden">
        <span>LIVE DEMO • www.barbers.com.my</span>
        {showReset && (
          <button
            type="button"
            onClick={resetDemoSandbox}
            title="Reset your local demo changes back to default"
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#113C2D]/25 bg-[#F4F7F5] px-2.5 py-0.5 text-[10px] font-semibold text-[#113C2D] transition hover:bg-[#E5ECE8]"
          >
            <RotateCcw className="h-2.5 w-2.5" />
            Reset Demo
          </button>
        )}
        <Link
          href="/onboarding?plan=trial"
          className="rounded-full bg-[#113C2D] px-2.5 py-0.5 text-[10px] font-semibold text-white transition hover:bg-[#0C2C21]"
        >
          Start Free Trial
        </Link>
      </div>
    </>
  );
}
