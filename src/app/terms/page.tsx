"use client";

import Link from "next/link";
import { ArrowLeft, Scissors } from "lucide-react";
import { LanguageToggle } from "@/components/LanguageToggle";
import { useLanguage } from "@/lib/i18n";

export default function TermsOfServicePage() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-[#F7F6F2] px-4 py-10 text-stone-900 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 transition hover:text-[#113C2D]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t("Back to Home", "Kembali ke Utama")}
          </Link>
          <LanguageToggle />
        </div>

        <article className="space-y-6 rounded-2xl border border-stone-200 bg-white p-6 shadow-xs sm:p-10">
          <div className="flex items-center gap-3 border-b border-stone-200 pb-5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#113C2D] text-white">
              <Scissors className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-stone-900">
                {t("Terms of Service", "Terma Perkhidmatan")}
              </h1>
              <p className="text-xs text-stone-500">
                www.barbers.com.my •{" "}
                {t("Last updated: December 2026", "Dikemas kini: Disember 2026")}
              </p>
            </div>
          </div>

          <div className="space-y-5 text-sm leading-relaxed text-stone-700">
            <section className="space-y-1.5">
              <h2 className="text-sm font-semibold text-stone-900">
                {t("1. Account Registration & SSM Verification", "1. Pendaftaran Akaun & Pengesahan SSM")}
              </h2>
              <p>
                {t(
                  "By registering a barbershop account on Barbers (www.barbers.com.my), you confirm that you are authorized to act for the business listed and that your business details—including SSM name, SSM registration number, phone number, email address, and shop address—are accurate. You are responsible for keeping your Staff PIN and Owner PIN confidential.",
                  "Dengan mendaftar akaun kedai gunting di Barbers (www.barbers.com.my), anda mengesahkan bahawa anda diberi kuasa untuk bertindak bagi pihak perniagaan tersebut dan semua maklumat termasuk nama SSM, nombor pendaftaran SSM, telefon, emel, dan alamat adalah tepat. Anda bertanggungjawab menjaga kerahsiaan PIN Staf dan PIN Pemilik anda."
                )}
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="text-sm font-semibold text-stone-900">
                {t("2. 7-Day Free Trial", "2. Percubaan Percuma 7 Hari")}
              </h2>
              <p>
                {t(
                  "Each registered SSM business entity is eligible for one (1) 7-day free trial with full Pro features and no upfront payment. When the trial expires, queue check-in and console actions will pause until you subscribe to a paid Monthly or Yearly plan.",
                  "Setiap entiti perniagaan SSM yang berdaftar layak untuk satu (1) percubaan percuma 7 hari dengan semua ciri Pro tanpa bayaran pendahuluan. Selepas tempoh percubaan tamat, daftar masuk giliran dan operasi konsol akan dihentikan sementara sehingga anda melanggan pelan Bulanan atau Tahunan."
                )}
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="text-sm font-semibold text-stone-900">
                {t("3. Subscription Plans & Billing (Monthly / Yearly)", "3. Pelan Langganan & Pengebilan (Bulanan / Tahunan)")}
              </h2>
              <p>
                {t(
                  "Paid plans (Starter, Pro, and Enterprise) are available on Monthly (30-day) or Yearly (365-day) billing cycles at the rates published on www.barbers.com.my. Payments are processed securely in Malaysian Ringgit (MYR) through ToyyibPay (FPX & DuitNow QR). Customer haircut payments made by Cash or DuitNow QR go directly to your barbershop with 0% commission from Barbers.",
                  "Pelan berbayar (Starter, Pro, dan Enterprise) ditawarkan secara Bulanan (30 hari) atau Tahunan (365 hari) mengikut kadar yang dipaparkan di www.barbers.com.my. Bayaran diproses dengan selamat dalam Ringgit Malaysia (MYR) melalui ToyyibPay (FPX & DuitNow QR). Bayaran gunting rambut pelanggan secara Tunai atau DuitNow QR terus masuk ke akaun kedai anda tanpa sebarang komisen."
                )}
              </p>
              <p>
                {t(
                  "You may stop renewing your plan at any time before your next billing date. Fees already paid for an active billing cycle are generally non-refundable once the cycle has commenced, except where required by Malaysian law.",
                  "Anda boleh berhenti memperbaharui pelan pada bila-bila masa sebelum tarikh bil seterusnya. Yuran yang telah dibayar bagi tempoh aktif tidak dikembalikan setelah tempoh bermula, kecuali seperti yang diperuntukkan oleh undang-undang Malaysia."
                )}
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="text-sm font-semibold text-stone-900">
                {t("4. Plan Limits & Enterprise Multi-Branch", "4. Had Pelan & Pelbagai Cawangan Enterprise")}
              </h2>
              <p>
                {t(
                  "Plan limits apply as shown on our pricing comparison table. Starter supports up to 3 active barbers and walk-in queues. Pro unlocks unlimited barbers, advance pre-booking, Lobby TV Queue Board, Digital Loyalty Cards, AI tools, and commission exports. Enterprise supports up to 5 barbershop branches registered under the same SSM number under one shared subscription.",
                  "Had pelan terpakai seperti yang dipaparkan di jadual perbandingan harga. Starter menyokong hingga 3 barber aktif dan giliran walk-in. Pro membuka barber tanpa had, tempahan awal, Papan Giliran TV Lobi, Kad Kesetiaan Digital, alat AI, dan laporan komisen. Enterprise menyokong hingga 5 cawangan di bawah nombor SSM yang sama dalam satu langganan."
                )}
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="text-sm font-semibold text-stone-900">
                {t("5. Acceptable Use & Your Data", "5. Penggunaan Dibenarkan & Data Anda")}
              </h2>
              <p>
                {t(
                  "You agree not to misuse the platform, attempt to bypass trial or plan limits, register duplicate SSM numbers fraudulently, upload unlawful content, or send unsolicited spam to customers who did not opt in. You retain ownership of your shop branding, service list, and customer records. Please note that Barbers is a software service only and does not supply physical hardware (iPad, TV, or tablets).",
                  "Anda bersetuju tidak menyalahgunakan platform, memintas had percubaan atau pelan, mendaftar nombor SSM palsu/pendua, memuat naik kandungan terlarang, atau menghantar spam kepada pelanggan yang tidak bersetuju. Anda mengekalkan pemilikan ke atas jenama kedai, senarai servis, dan rekod pelanggan anda. Barbers hanya menyediakan perisian tanpa perkakasan fizikal (iPad, TV, atau tablet)."
                )}
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="text-sm font-semibold text-stone-900">
                {t("6. Contact & Support", "6. Hubungi & Sokongan")}
              </h2>
              <p>
                {t("For questions about these terms or your account, contact us at ", "Untuk sebarang pertanyaan mengenai terma ini atau akaun anda, hubungi kami di ")}
                <a
                  href="mailto:barbersinfosys@gmail.com"
                  className="font-semibold text-[#113C2D] hover:underline"
                >
                  barbersinfosys@gmail.com
                </a>
                .
              </p>
            </section>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-5 text-xs">
            <Link
              href="/privacy"
              className="font-medium text-[#113C2D] hover:underline"
            >
              {t("Read Privacy Notice →", "Baca Notis Privasi →")}
            </Link>
            <Link
              href="/onboarding"
              className="rounded-lg bg-[#113C2D] px-4 py-2 font-semibold text-white transition hover:bg-[#0C2C21]"
            >
              {t("Register Barbershop", "Daftar Kedai Gunting")}
            </Link>
          </div>
        </article>
      </div>
    </div>
  );
}
