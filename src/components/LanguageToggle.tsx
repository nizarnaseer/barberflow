"use client";

import { useLanguage } from "@/lib/i18n";

export function LanguageToggle({
  className = "",
  includeTamil = false,
}: {
  className?: string;
  includeTamil?: boolean;
}) {
  const { lang, setLang } = useLanguage();

  if (includeTamil) {
    const thumbTranslate =
      lang === "ta"
        ? "translate-x-[200%]"
        : lang === "bm"
          ? "translate-x-full"
          : "translate-x-0";
    return (
      <div
        role="radiogroup"
        aria-label="Language"
        className={`relative inline-grid h-8 w-[116px] shrink-0 grid-cols-3 items-center rounded-full border border-stone-200 bg-stone-100/90 p-0.5 shadow-inner select-none ${className}`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc((100%-4px)/3)] rounded-full bg-[#113C2D] shadow-xs transition-transform duration-200 ease-out ${thumbTranslate}`}
        />
        <button
          type="button"
          role="radio"
          aria-checked={lang === "en"}
          onClick={() => setLang("en")}
          className={`relative z-10 flex h-full cursor-pointer items-center justify-center rounded-full text-[10px] font-semibold tracking-wide transition-colors duration-200 ${
            lang === "en" ? "text-white" : "text-stone-600 hover:text-stone-900"
          }`}
        >
          EN
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={lang === "bm"}
          onClick={() => setLang("bm")}
          className={`relative z-10 flex h-full cursor-pointer items-center justify-center rounded-full text-[10px] font-semibold tracking-wide transition-colors duration-200 ${
            lang === "bm" ? "text-white" : "text-stone-600 hover:text-stone-900"
          }`}
        >
          BM
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={lang === "ta"}
          onClick={() => setLang("ta")}
          className={`relative z-10 flex h-full cursor-pointer items-center justify-center rounded-full text-[10px] font-semibold transition-colors duration-200 ${
            lang === "ta" ? "text-white" : "text-stone-600 hover:text-stone-900"
          }`}
        >
          தமிழ்
        </button>
      </div>
    );
  }

  const isBm = lang === "bm";

  return (
    <div
      role="radiogroup"
      aria-label="Language"
      className={`relative inline-grid h-8 w-[76px] shrink-0 grid-cols-2 items-center rounded-full border border-stone-200 bg-stone-100/90 p-0.5 shadow-inner select-none ${className}`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-[#113C2D] shadow-xs transition-transform duration-200 ease-out ${
          isBm ? "translate-x-full" : "translate-x-0"
        }`}
      />
      <button
        type="button"
        role="radio"
        aria-checked={!isBm}
        onClick={() => setLang("en")}
        className={`relative z-10 flex h-full cursor-pointer items-center justify-center rounded-full text-[11px] font-semibold tracking-wide transition-colors duration-200 ${
          !isBm ? "text-white" : "text-stone-600 hover:text-stone-900"
        }`}
      >
        EN
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={isBm}
        onClick={() => setLang("bm")}
        className={`relative z-10 flex h-full cursor-pointer items-center justify-center rounded-full text-[11px] font-semibold tracking-wide transition-colors duration-200 ${
          isBm ? "text-white" : "text-stone-600 hover:text-stone-900"
        }`}
      >
        BM
      </button>
    </div>
  );
}
