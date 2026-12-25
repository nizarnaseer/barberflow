"use client";

import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { LanguageToggle } from "@/components/LanguageToggle";
import { useLanguage } from "@/lib/i18n";

export default function PrivacyNoticePage() {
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
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-stone-900">
                {t("Privacy Notice", "Notis Privasi")}
              </h1>
              <p className="text-xs text-stone-500">
                www.barbers.com.my •{" "}
                {t(
                  "Aligned with Malaysia PDPA 2010 • December 2026",
                  "Selaras dengan Akta PDPA 2010 Malaysia • Disember 2026"
                )}
              </p>
            </div>
          </div>

          <div className="space-y-5 text-sm leading-relaxed text-stone-700">
            <section className="space-y-1.5">
              <h2 className="text-sm font-semibold text-stone-900">
                {t("1. Information We Collect", "1. Maklumat Yang Kami Kumpul")}
              </h2>
              <p>
                {t(
                  "When you register and use Barbers, we collect shop owner and business information including owner name, email address, phone number, barbershop name, logo, SSM name and registration number, shop address, operating hours, and subscription billing status. For your customers who check in via your QR link, we store their name, phone number, selected services, booking/queue timestamps, payment method, and optional loyalty stamp balances.",
                  "Apabila anda mendaftar dan menggunakan Barbers, kami mengumpul maklumat pemilik dan perniagaan termasuk nama pemilik, alamat emel, nombor telefon, nama kedai, logo, nama dan nombor pendaftaran SSM, alamat kedai, waktu operasi, dan status langganan. Bagi pelanggan yang mendaftar masuk melalui pautan QR anda, kami menyimpan nama, nombor telefon, servis dipilih, masa giliran, kaedah bayaran, serta baki cop kesetiaan (jika diaktifkan)."
                )}
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="text-sm font-semibold text-stone-900">
                {t("2. How We Use Your Data", "2. Bagaimana Kami Menggunakan Data Anda")}
              </h2>
              <p>
                {t(
                  "We process this information strictly to operate your barbershop queue system, display live chair availability, verify one-time 7-day trials per SSM, issue subscription invoices and welcome emails (including your shop links and PINs), send pre-booking or renewal reminders, run optional loyalty stamp detection by phone number, and generate sales/commission reports for your owner console.",
                  "Kami memproses maklumat ini semata-mata untuk mengendalikan sistem giliran kedai gunting anda, memaparkan status kerusi secara langsung, mengesahkan percubaan percuma 7 hari bagi setiap SSM, menghantar emel alu-aluan (termasuk pautan & PIN), peringatan tempahan/pembaharuan, pengesanan kad kesetiaan digital, serta laporan jualan dan komisen."
                )}
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="text-sm font-semibold text-stone-900">
                {t("3. Optional Tips & Offers Emails", "3. Emel Tip & Promosi Pilihan")}
              </h2>
              <p>
                {t(
                  "If you tick the optional marketing checkbox during signup, we may occasionally email product updates, barbershop growth tips, and special Barbers offers. You can opt out at any time by replying or emailing us at barbersinfosys@gmail.com.",
                  "Jika anda menanda kotak pilihan pemasaran semasa pendaftaran, kami mungkin menghantar kemas kini produk, tip pengurusan kedai, dan tawaran khas Barbers. Anda boleh berhenti melanggan pada bila-bila masa dengan mengemel barbersinfosys@gmail.com."
                )}
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="text-sm font-semibold text-stone-900">
                {t("4. Data Sharing & Security", "4. Perkongsian Data & Keselamatan")}
              </h2>
              <p>
                {t(
                  "We never sell your data or your customers' phone numbers to third parties. Data is shared only with essential service providers required to run the platform—such as ToyyibPay (for FPX & DuitNow QR subscription payments), Resend (for transactional emails), and our cloud database host. We apply reasonable technical safeguards including HTTPS encryption, PIN-gated console access, and per-shop data isolation.",
                  "Kami tidak pernah menjual data anda atau nombor telefon pelanggan kepada pihak ketiga. Data hanya dikongsi dengan penyedia perkhidmatan penting seperti ToyyibPay (pembayaran FPX & DuitNow QR), Resend (penghantaran emel), dan hos pangkalan data awan kami dengan kawalan keselamatan HTTPS dan pengasingan data setiap kedai."
                )}
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="text-sm font-semibold text-stone-900">
                {t("5. Access, Correction & Deletion", "5. Akses, Pembetulan & Pemadaman Data")}
              </h2>
              <p>
                {t(
                  "You may update your shop details, barbers, and PINs anytime inside your Operations Console. To request a copy of your account data or permanent deletion of your barbershop record, please email ",
                  "Anda boleh mengemas kini maklumat kedai, barber, dan PIN bila-bila masa dalam Konsol Operasi. Untuk memohon salinan atau pemadaman kekal data akaun kedai anda, sila emel "
                )}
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
              href="/terms"
              className="font-medium text-[#113C2D] hover:underline"
            >
              {t("← Read Terms of Service", "← Baca Terma Perkhidmatan")}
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
