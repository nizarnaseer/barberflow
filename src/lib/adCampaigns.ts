export type AdLang = "en" | "bm" | "manglish";

export type AdCampaignId =
  | "soft-launch"
  | "what-we-give"
  | "own-booking-url"
  | "zero-commission"
  | "auto-reminders";

export interface LocalizedSceneCopy {
  tag: string;
  title: string;
  sub: string;
  voiceover: string;
}

export interface AdScene {
  image: string;
  hotspotX: string;
  hotspotY: string;
  copy: Record<AdLang, LocalizedSceneCopy>;
}

export interface LocalizedCampaignMeta {
  name: string;
  badge: string;
  summary: string;
  outroTitle: string;
  outroSub: string;
  outroCta: string;
  outroVoiceover: string;
  barCta: string;
  socialCaption: string;
}

export interface AdCampaign {
  id: AdCampaignId;
  scenes: AdScene[];
  meta: Record<AdLang, LocalizedCampaignMeta>;
}

export function getVoiceoverUrl(
  campaignId: AdCampaignId,
  lang: AdLang,
  sceneKey: string | number
): string {
  return `/demo/vo/${campaignId}-${lang}-${sceneKey}.m4a`;
}

export const AD_CAMPAIGNS: AdCampaign[] = [
  {
    id: "soft-launch",
    meta: {
      en: {
        name: "Soft Launch",
        badge: "Launch Video",
        summary: "Announce www.barbers.com.my — own booking URL, QR queue & zero hardware cost.",
        outroTitle: "Start Your 7-Day Free Trial",
        outroSub: "RM 0 Upfront • Your Own Booking URL in 1 Minute",
        outroCta: "Launch at www.barbers.com.my",
        outroVoiceover:
          "We are officially soft launching. Try Barbers free for seven days at w w w dot barbers dot com dot m y.",
        barCta: "Soft Launch Offer • 7-Day Free Trial → www.barbers.com.my",
        socialCaption:
          "Soft Launch Alert! Introducing Barbers (www.barbers.com.my) — built for Malaysian barbershops.\n\nGet your own booking URL (www.barbers.com.my/s/yourshop), live QR walk-in queue, Lobby TV Queue Board & direct DuitNow QR checkout.\n\nZero hardware cost. Start your 7-Day Free Trial (RM 0) today!\n\n#BarbersMY #BarbershopMalaysia #BarberLifeMY #SistemBarbershop #QueueSystemMY",
      },
      bm: {
        name: "Pelancaran Awal",
        badge: "Video Pelancaran",
        summary: "Perkenalkan www.barbers.com.my — link booking sendiri, giliran QR & tanpa perkakasan.",
        outroTitle: "Cuba Percuma 7 Hari Sekarang",
        outroSub: "RM 0 Deposit • Link Booking Sendiri dalam 1 Minit",
        outroCta: "Daftar di www.barbers.com.my",
        outroVoiceover:
          "Pelancaran awal kini dibuka. Cuba Barbers secara percuma tujuh hari di w w w dot barbers dot com dot m y.",
        barCta: "Tawaran Pelancaran • Percuma 7 Hari → www.barbers.com.my",
        socialCaption:
          "Pelancaran Awal Barbers! (www.barbers.com.my) — Sistem moden khas untuk barbershop di Malaysia.\n\nDapatkan link tempahan kedai anda sendiri, sistem giliran QR, papan TV lobi & bayaran terus DuitNow QR.\n\nTak perlu beli iPad atau kotak TV khas. Cuba percuma 7 hari (RM 0) hari ini!\n\n#BarbersMY #BarbershopMalaysia #SistemBarbershop #BarberMelayu #UsahawanBarber",
      },
      manglish: {
        name: "Soft Launch (Manglish)",
        badge: "Launch Video",
        summary: "Santai soft launch pitch — own booking link, QR queue & zero hardware cost.",
        outroTitle: "Try 7 Days Free First Lah!",
        outroSub: "RM 0 Upfront • Your Own Booking Link in 1 Minute",
        outroCta: "Sign Up at www.barbers.com.my",
        outroVoiceover:
          "Soft launch is live now! Try Barbers free seven days first at w w w dot barbers dot com dot m y.",
        barCta: "Try 7 Days Free • www.barbers.com.my",
        socialCaption:
          "Finally soft launch! Barbers (www.barbers.com.my) made for Malaysian barbershops.\n\nGet your own booking link, customer scan QR queue, TV Queue Board & direct DuitNow QR.\n\nNo need buy expensive hardware. Try 7 days free first at www.barbers.com.my!\n\n#BarbersMY #BarbershopMalaysia #BarberLifeMY #QueueSystem",
      },
    },
    scenes: [
      {
        image: "/demo/01-home.png",
        hotspotX: "22%",
        hotspotY: "46%",
        copy: {
          en: {
            tag: "SOFT LAUNCH • BARBERS",
            title: "We're Live! Meet Barbers",
            sub: "The smart queue & booking platform built for Malaysian barbershops.",
            voiceover:
              "Introducing Barbers, the modern queue and booking system built to make every barbershop owner's life easier.",
          },
          bm: {
            tag: "PELANCARAN AWAL • BARBERS",
            title: "Kini Rasmi! Kenali Barbers",
            sub: "Sistem giliran & tempahan pintar khas untuk barbershop Malaysia.",
            voiceover:
              "Memperkenalkan Barbers, sistem giliran dan tempahan pintar yang memudahkan urusan harian pemilik barbershop.",
          },
          manglish: {
            tag: "SOFT LAUNCH • BARBERS",
            title: "Finally Live! Meet Barbers",
            sub: "Smart queue & booking system to make barber life so much easier.",
            voiceover:
              "Big news boss! We just soft launched Barbers, a smart system to make running your barbershop super easy.",
          },
        },
      },
      {
        image: "/demo/02-onboarding.png",
        hotspotX: "50%",
        hotspotY: "35%",
        copy: {
          en: {
            tag: "YOUR OWN BOOKING URL",
            title: "Your Shop Gets Its Own Link",
            sub: "Share www.barbers.com.my/s/yourshop on Instagram, TikTok & Google.",
            voiceover:
              "Register in one minute and get your own booking U R L to share on Instagram, TikTok, and Google Maps.",
          },
          bm: {
            tag: "LINK TEMPAHAN SENDIRI",
            title: "Kedai Anda Ada Link Sendiri",
            sub: "Kongsi www.barbers.com.my/s/kedaianda di IG, TikTok & Google.",
            voiceover:
              "Daftar dalam satu minit sahaja dan terus dapat link tempahan kedai sendiri untuk dikongsi di Instagram, TikTok, dan Google.",
          },
          manglish: {
            tag: "OWN BOOKING URL",
            title: "Your Own Shop Booking Link",
            sub: "Put www.barbers.com.my/s/yourshop on IG, TikTok & WhatsApp.",
            voiceover:
              "Sign up one minute only, straightaway get your own booking link to put on Instagram, TikTok, and Google Maps.",
          },
        },
      },
      {
        image: "/demo/03-checkin.png",
        hotspotX: "28%",
        hotspotY: "72%",
        copy: {
          en: {
            tag: "QR WALK-IN CHECK-IN",
            title: "Customers Scan & Book in Seconds",
            sub: "Live Busy, Available & Off barber status — zero app download.",
            voiceover:
              "Customers just scan your shop Q R code to see which barber is free and join the queue without downloading any app.",
          },
          bm: {
            tag: "DAFTAR MASUK QR",
            title: "Pelanggan Scan & Tempah Terus",
            sub: "Lihat status barber Busy, Available & Off tanpa muat turun aplikasi.",
            voiceover:
              "Pelanggan hanya imbas kod Q R kedai untuk lihat barber mana yang kosong dan terus masuk giliran tanpa muat turun aplikasi.",
          },
          manglish: {
            tag: "QR CHECK-IN",
            title: "Scan QR, Zero Waiting Pening",
            sub: "Customers straightaway see Busy, Available & Off barber status.",
            voiceover:
              "Walk-in customers just scan your Q R code, see which barber is free, and queue straight from their phone.",
          },
        },
      },
      {
        image: "/demo/04-display.png",
        hotspotX: "74%",
        hotspotY: "74%",
        copy: {
          en: {
            tag: "ZERO HARDWARE COST",
            title: "Runs on Any TV, iPad or Phone",
            sub: "Live Lobby Queue Board, optional voice call-out & YouTube ambience.",
            voiceover:
              "Best of all, no expensive hardware needed. Open your live queue board with voice call-out and music right on any smart T V.",
          },
          bm: {
            tag: "TANPA KOS PERKAKASAN",
            title: "Guna TV, iPad & Telefon Sedia Ada",
            sub: "Papan giliran lobi, panggilan suara & muzik YouTube automatik.",
            voiceover:
              "Paling menarik, tiada perkakasan mahal diperlukan. Buka papan giliran dengan panggilan suara dan muzik terus di Smart T V anda.",
          },
          manglish: {
            tag: "ZERO HARDWARE",
            title: "Use Your Own TV, iPad or Phone",
            sub: "Live Queue Board, voice call-out & YouTube ambience built in.",
            voiceover:
              "No need buy new iPad or T V box. Just open on your own smart T V with live queue, voice call-out, and background music.",
          },
        },
      },
    ],
  },
  {
    id: "what-we-give",
    meta: {
      en: {
        name: "What We Have & Give",
        badge: "Full Benefits",
        summary: "Show owners & customers every feature included inside www.barbers.com.my.",
        outroTitle: "Everything Your Shop Needs",
        outroSub: "7-Day Free Trial • Starter RM 49 • Pro RM 99 / month",
        outroCta: "Explore www.barbers.com.my",
        outroVoiceover:
          "Everything your barbershop needs in one simple link. Start your free trial today at w w w dot barbers dot com dot m y.",
        barCta: "Full Barbershop Suite • Start Free → www.barbers.com.my",
        socialCaption:
          "What do you & your customers get with Barbers (www.barbers.com.my)?\n\n- Your own shop booking URL & automatic Google SEO\n- Live QR check-in (Busy / Available / Off status)\n- Pre-booking with conflict protection + AI Style Recommender\n- Lobby TV Queue Board + optional Voice Call-Out + YouTube Music\n- Direct Cash & DuitNow QR checkout (0% commission)\n- Owner Top Barber ranking & CSV/PDF commission reports\n\nStart free for 7 days at www.barbers.com.my!\n\n#BarbersMY #BarbershopMalaysia #BarberTech #QueueSystem #SistemBarbershop",
      },
      bm: {
        name: "Apa Yang Kami Sediakan",
        badge: "Semua Kelebihan",
        summary: "Tunjukkan kepada pemilik & pelanggan semua ciri lengkap dalam www.barbers.com.my.",
        outroTitle: "Semua Keperluan Kedai Anda",
        outroSub: "Percuma 7 Hari • Starter RM 49 • Pro RM 99 / bulan",
        outroCta: "Layari www.barbers.com.my",
        outroVoiceover:
          "Segala keperluan barbershop anda dalam satu sistem mudah. Mulakan percubaan percuma tujuh hari di w w w dot barbers dot com dot m y.",
        barCta: "Lengkap untuk Barbershop • Percuma 7 Hari → www.barbers.com.my",
        socialCaption:
          "Apa yang pemilik & pelanggan dapat bila guna Barbers (www.barbers.com.my)?\n\n- Link tempahan kedai sendiri & SEO Google automatik\n- Giliran QR dengan status barber Busy / Available / Off\n- Pre-book tanpa bertindih + cadangan stail rambut AI\n- Papan TV lobi + panggilan suara & muzik YouTube\n- Bayaran terus Tunai & DuitNow QR (0% komisen)\n- Ranking barber terbaik & laporan komisen CSV/PDF\n\nCuba percuma 7 hari di www.barbers.com.my!\n\n#BarbersMY #BarbershopMalaysia #SistemBarbershop #UsahawanBarber",
      },
      manglish: {
        name: "What We Give (Manglish)",
        badge: "Full Benefits",
        summary: "All features we give to both shop owners and walk-in customers.",
        outroTitle: "All-In-One For Your Shop!",
        outroSub: "7-Day Free Trial • Starter RM 49 • Pro RM 99 / month",
        outroCta: "Check Out www.barbers.com.my",
        outroVoiceover:
          "Everything your shop and customers need, all in one system. Try free seven days at w w w dot barbers dot com dot m y.",
        barCta: "All-In-One Shop System → www.barbers.com.my",
        socialCaption:
          "Here is what we give to your barbershop & your customers with Barbers (www.barbers.com.my):\n\n- Your own booking link + Google SEO\n- Live QR check-in (no app download)\n- Pre-book slots with zero double-booking + AI Haircut Recommender\n- TV Queue Board + Voice Call-Out + YouTube music\n- Direct Cash & DuitNow QR (0% commission)\n- Owner Top Barber ranking & CSV/PDF report\n\nTry 7 days free first at www.barbers.com.my!\n\n#BarbersMY #BarbershopMalaysia #BarberLifeMY #SistemBarbershop",
      },
    },
    scenes: [
      {
        image: "/demo/03-checkin.png",
        hotspotX: "28%",
        hotspotY: "72%",
        copy: {
          en: {
            tag: "FOR CUSTOMERS",
            title: "Live Chair Availability & QR Queue",
            sub: "Zero waiting confusion — track your queue position live on your phone.",
            voiceover:
              "For your customers, they scan Q R to check live barber availability, estimated wait time, and track their turn from their phone.",
          },
          bm: {
            tag: "UNTUK PELANGGAN",
            title: "Status Kerusi & Giliran Secara Live",
            sub: "Tiada lagi keliru menunggu — pantau giliran terus dari telefon.",
            voiceover:
              "Untuk pelanggan, mereka hanya imbas Q R untuk lihat kekosongan barber, anggaran masa menunggu, dan pantau giliran secara langsung.",
          },
          manglish: {
            tag: "FOR CUSTOMERS",
            title: "Live Barber Status & Queue Tracker",
            sub: "No need stand around waiting — track turn straight from phone.",
            voiceover:
              "For customers, just scan Q R to see who is free, how long to wait, and track their ticket live from their phone.",
          },
        },
      },
      {
        image: "/demo/03b-booking-form.png",
        hotspotX: "72%",
        hotspotY: "20%",
        copy: {
          en: {
            tag: "BOOKING + AI STYLIST",
            title: "Pre-Book Slots & AI Style Recommender",
            sub: "Conflict-proof time slots + AI haircut notes sent straight to the barber.",
            voiceover:
              "Customers can walk in or pre-book future slots with double-booking protection, plus an A I style recommender attached to their ticket.",
          },
          bm: {
            tag: "TEMPAHAN + AI STAIL",
            title: "Pre-Book & Cadangan Stail AI",
            sub: "Slot masa anti-bertindih dengan nota stail terus kepada barber.",
            voiceover:
              "Pelanggan boleh walk-in atau pre-book slot tanpa risiko bertindih, lengkap dengan cadangan gaya rambut A I untuk barber.",
          },
          manglish: {
            tag: "BOOKING + AI STYLE",
            title: "Pre-Book + AI Haircut Recommender",
            sub: "Zero double-booking + AI style note sent right to barber chair.",
            voiceover:
              "Walk-in or pre-book both can! No double-booking clash, plus got A I style recommender straight to the barber.",
          },
        },
      },
      {
        image: "/demo/04-display.png",
        hotspotX: "74%",
        hotspotY: "74%",
        copy: {
          en: {
            tag: "LOBBY TV EXPERIENCE",
            title: "TV Queue Board, Voice & Music",
            sub: "Now Serving, Up Next, chime + optional voice call-out & YouTube ambience.",
            voiceover:
              "In your lobby, any smart T V becomes a clean queue board with chime alerts, optional voice call-out, and YouTube background music.",
          },
          bm: {
            tag: "PENGALAMAN TV LOBI",
            title: "Papan TV, Panggilan Suara & Muzik",
            sub: "Now Serving, Up Next, loceng panggilan & muzik latar YouTube.",
            voiceover:
              "Di ruang menunggu, Smart T V memaparkan giliran semasa, loceng, panggilan suara pilihan, serta muzik latar YouTube.",
          },
          manglish: {
            tag: "LOBBY TV BOARD",
            title: "TV Queue Board + Voice + Music",
            sub: "Now Serving, bell chime, optional voice call-out & YouTube songs.",
            voiceover:
              "Your lobby T V shows Now Serving, plays chime and optional voice call-out, plus smooth YouTube music all day.",
          },
        },
      },
      {
        image: "/demo/05-console.png",
        hotspotX: "65%",
        hotspotY: "42%",
        copy: {
          en: {
            tag: "FOR BARBERS & CASHIER",
            title: "1-Tap Floor Console & DuitNow QR",
            sub: "Start cut, complete & collect Cash or DuitNow QR — 0% system commission.",
            voiceover:
              "Your barbers run everything with one tap on any phone or iPad, accepting direct cash or DuitNow Q R with zero commission.",
          },
          bm: {
            tag: "UNTUK BARBER & KAUNTER",
            title: "Konsol 1-Klik & DuitNow QR",
            sub: "Mula potong, selesai & terima Tunai atau DuitNow QR tanpa komisen.",
            voiceover:
              "Barber anda kawal giliran dengan satu klik di telefon atau iPad, dan terima bayaran tunai atau DuitNow Q R tanpa sebarang komisen.",
          },
          manglish: {
            tag: "EASY STAFF CONSOLE",
            title: "1-Tap Control & Direct DuitNow QR",
            sub: "Start cut, complete & collect Cash or QR with 0% commission.",
            voiceover:
              "Your staff tap once to start or finish cut, collect cash or DuitNow Q R direct — zero commission taken.",
          },
        },
      },
      {
        image: "/demo/06-owner-ranking.png",
        hotspotX: "52%",
        hotspotY: "40%",
        copy: {
          en: {
            tag: "FOR SHOP OWNERS",
            title: "Top Barbers & Commission Reports",
            sub: "Daily & monthly Cash vs QR totals with 1-click CSV & PDF export.",
            voiceover:
              "Owners see daily and monthly sales, top barber rankings, and export commission reports to C S V or P D F in one click.",
          },
          bm: {
            tag: "UNTUK PEMILIK KEDAI",
            title: "Ranking Barber & Laporan Komisen",
            sub: "Jualan harian dan bulanan Tunai vs QR dengan eksport CSV & PDF.",
            voiceover:
              "Pemilik dapat pantau jualan harian dan bulanan, ranking barber terbaik, serta eksport laporan komisen ke C S V atau P D F.",
          },
          manglish: {
            tag: "FOR BOSS / OWNER",
            title: "Top Barber Ranking & Closing Report",
            sub: "Daily & monthly Cash vs QR totals + 1-click CSV & PDF export.",
            voiceover:
              "Boss can check daily and monthly sales, see who is number one barber, and download commission report in one click.",
          },
        },
      },
      {
        image: "/demo/02-onboarding.png",
        hotspotX: "50%",
        hotspotY: "35%",
        copy: {
          en: {
            tag: "AUTO SETUP & SEO",
            title: "Your Own Link, Emails & Google SEO",
            sub: "Upload logo & SSM — instant links, PINs email & local search visibility.",
            voiceover:
              "We also set up your dedicated link, onboarding emails with staff and owner P I Ns, and automatic Google S E O for your shop.",
          },
          bm: {
            tag: "TETAPAN & SEO AUTOMATIK",
            title: "Link Sendiri, E-mel & SEO Google",
            sub: "Muat naik logo & SSM — terus sedia di carian Google tempatan.",
            voiceover:
              "Kami turut sediakan link kedai khas, e-mel maklumat P I N staf dan pemilik, serta S E O Google secara automatik.",
          },
          manglish: {
            tag: "AUTO SETUP & SEO",
            title: "Own Link, Auto Email & Google SEO",
            sub: "Upload logo & SSM — Google SEO and PIN emails settle automatically.",
            voiceover:
              "We even give your own shop link, auto email your staff and owner P I Ns, and handle Google S E O for you.",
          },
        },
      },
    ],
  },
  {
    id: "own-booking-url",
    meta: {
      en: {
        name: "Ad #1: Own Booking URL",
        badge: "Marketing Ad",
        summary: "Stop replying to WhatsApp DMs mid-cut — put your own booking link in IG & TikTok bio.",
        outroTitle: "Get Your Own Shop Link Today",
        outroSub: "www.barbers.com.my/s/yourshop • From RM 49/mo",
        outroCta: "Claim Your Link at www.barbers.com.my",
        outroVoiceover:
          "Stop losing bookings in your D M s. Claim your own booking link today at w w w dot barbers dot com dot m y.",
        barCta: "Claim Your Booking Link → www.barbers.com.my",
        socialCaption:
          "Still stopping mid-haircut just to reply 'boss slot 5pm ada?' on WhatsApp?\n\nWith Barbers, your shop gets its own booking URL: www.barbers.com.my/s/yourshop\n\nPaste it in your Instagram bio, TikTok bio & Google Maps — customers book themselves in 10 seconds!\n\nStart free for 7 days at www.barbers.com.my.\n\n#BarbersMY #BarbershopMalaysia #BarberBooking #OnlineBookingMY",
      },
      bm: {
        name: "Iklan #1: Link Booking Sendiri",
        badge: "Iklan Pemasaran",
        summary: "Tak perlu berhenti potong rambut untuk balas WhatsApp — letak link di bio IG & TikTok.",
        outroTitle: "Dapatkan Link Kedai Anda",
        outroSub: "www.barbers.com.my/s/kedaianda • Dari RM 49/bln",
        outroCta: "Daftar di www.barbers.com.my",
        outroVoiceover:
          "Jangan biar pelanggan terlepas di mesej. Dapatkan link tempahan kedai anda sendiri di w w w dot barbers dot com dot m y.",
        barCta: "Link Booking Kedai Sendiri → www.barbers.com.my",
        socialCaption:
          "Masih berhenti potong rambut semata-mata nak balas WhatsApp 'boss pukul 5 ada slot?'?\n\nDengan Barbers, kedai anda terus ada link sendiri: www.barbers.com.my/s/kedaianda\n\nLetak di bio IG, TikTok & Google Maps — pelanggan tempah sendiri dalam 10 saat!\n\nCuba percuma 7 hari di www.barbers.com.my.\n\n#BarbersMY #BarbershopMalaysia #SistemBooking #BarberMalaysia",
      },
      manglish: {
        name: "Ad #1: Own Booking Link",
        badge: "Marketing Ad",
        summary: "Stop replying 'slot 5pm got or not?' while holding clippers.",
        outroTitle: "Claim Your Own Shop Link!",
        outroSub: "www.barbers.com.my/s/yourshop • From RM 49/mo",
        outroCta: "Sign Up at www.barbers.com.my",
        outroVoiceover:
          "No more missing bookings in WhatsApp. Get your own shop link now at w w w dot barbers dot com dot m y.",
        barCta: "Get Your Own Link → www.barbers.com.my",
        socialCaption:
          "Still holding clipper while replying 'boss 5pm free ah?' on WhatsApp?\n\nGet your own booking link: www.barbers.com.my/s/yourshop\n\nPut in IG bio, TikTok bio & Google Maps — customers self-book in 10 seconds!\n\nTry 7 days free at www.barbers.com.my.\n\n#BarbersMY #BarbershopMalaysia #BarberLifeMY",
      },
    },
    scenes: [
      {
        image: "/demo/05-console.png",
        hotspotX: "40%",
        hotspotY: "35%",
        copy: {
          en: {
            tag: "STOP DM CHAOS",
            title: "Stop Replying WhatsApp Mid-Haircut",
            sub: "Focus on your craft while customers book themselves 24/7.",
            voiceover:
              "Tired of stopping mid-haircut just to reply WhatsApp messages asking if you have an open slot?",
          },
          bm: {
            tag: "TAMATKAN MASALAH DM",
            title: "Tak Perlu Balas WhatsApp Tengah Potong",
            sub: "Fokus pada potongan sementara pelanggan tempah sendiri 24 jam.",
            voiceover:
              "Penat asyik berhenti tengah potong rambut hanya untuk balas mesej pelanggan yang tanya slot kosong?",
          },
          manglish: {
            tag: "NO MORE DM STRESS",
            title: "Stop Replying WhatsApp Mid-Cut",
            sub: "Focus cutting hair — let customers book themselves 24/7.",
            voiceover:
              "Sian right, tengah fade customer rambut, phone keep ringing ask got slot or not?",
          },
        },
      },
      {
        image: "/demo/02-onboarding.png",
        hotspotX: "50%",
        hotspotY: "35%",
        copy: {
          en: {
            tag: "OWN BRANDED LINK",
            title: "Put Your Own Link in IG & TikTok Bio",
            sub: "www.barbers.com.my/s/yourshop — with your logo, hours & SSM.",
            voiceover:
              "With Barbers, your shop gets its own branded U R L ready for your Instagram bio, TikTok bio, and Google Maps.",
          },
          bm: {
            tag: "LINK JENAMA SENDIRI",
            title: "Letak Link Sendiri di Bio IG & TikTok",
            sub: "www.barbers.com.my/s/kedaianda — lengkap logo, waktu & SSM.",
            voiceover:
              "Dengan Barbers, kedai anda dapat link rasmi sendiri untuk diletakkan di bio Instagram, TikTok, dan Google Maps.",
          },
          manglish: {
            tag: "OWN BIO LINK",
            title: "Stick Your Link in IG & TikTok Bio",
            sub: "www.barbers.com.my/s/yourshop — complete with your shop logo.",
            voiceover:
              "With Barbers, you get your own shop U R L to put straight in Instagram bio, TikTok bio, and Google Maps.",
          },
        },
      },
      {
        image: "/demo/03b-booking-form.png",
        hotspotX: "72%",
        hotspotY: "20%",
        copy: {
          en: {
            tag: "10-SECOND BOOKING",
            title: "Customers Self-Book Without App",
            sub: "Choose service, favorite barber, time slot & live confirmation.",
            voiceover:
              "Customers tap once, pick their service and favorite barber, and lock their slot in ten seconds flat.",
          },
          bm: {
            tag: "TEMPAHAN 10 SAAT",
            title: "Tempah Sendiri Tanpa Muat Turun App",
            sub: "Pilih servis, barber kegemaran, masa & terus sah.",
            voiceover:
              "Pelanggan klik sekali, pilih servis dan barber kegemaran, dan sahkan tempahan dalam sepuluh saat sahaja.",
          },
          manglish: {
            tag: "10-SECOND BOOKING",
            title: "Self-Book Fast, Zero App Needed",
            sub: "Pick service, pick barber, lock slot — done in 10 seconds.",
            voiceover:
              "Customers click once, pick service and favorite barber, and confirm slot in ten seconds only.",
          },
        },
      },
      {
        image: "/demo/07-billing.png",
        hotspotX: "50%",
        hotspotY: "50%",
        copy: {
          en: {
            tag: "SIMPLE PRICING",
            title: "Start RM 0 — Plans From RM 49/mo",
            sub: "Pay securely via ToyyibPay FPX online banking. Cancel anytime.",
            voiceover:
              "Start free for seven days, then keep your shop online from just forty-nine ringgit a month via ToyyibPay F P X.",
          },
          bm: {
            tag: "HARGA MUDAH & TELUS",
            title: "Mula RM 0 — Pelan Dari RM 49/bln",
            sub: "Bayar selamat guna ToyyibPay FPX. Boleh tamat bila-bila masa.",
            voiceover:
              "Cuba percuma tujuh hari dahulu, kemudian langgan hanya dari empat puluh sembilan ringgit sebulan melalui ToyyibPay F P X.",
          },
          manglish: {
            tag: "SUPER AFFORDABLE",
            title: "Start RM 0 — Only From RM 49/mo",
            sub: "Pay easy with ToyyibPay FPX online banking. No contract.",
            voiceover:
              "Try seven days free first, after that only forty-nine ringgit per month via ToyyibPay F P X.",
          },
        },
      },
    ],
  },
  {
    id: "zero-commission",
    meta: {
      en: {
        name: "Ad #2: Zero Commission",
        badge: "Marketing Ad",
        summary: "Keep 100% of your haircut sales — no hardware cost, no per-booking cut.",
        outroTitle: "Keep 100% of Every Haircut",
        outroSub: "Flat Monthly Fee • Zero Hardware • Direct DuitNow QR",
        outroCta: "Start Free at www.barbers.com.my",
        outroVoiceover:
          "Stop paying commission on your own customers. Start free at w w w dot barbers dot com dot m y.",
        barCta: "0% Commission • Keep 100% → www.barbers.com.my",
        socialCaption:
          "Why give away a cut of every haircut to booking apps?\n\nWith Barbers:\n- 0% commission per booking\n- Customers pay your shop directly (Cash or your own DuitNow QR)\n- Zero hardware to buy — use phones, iPad & Smart TV you already own\n- Automatic Cash vs QR + Barber Commission closing reports\n\nStart your 7-Day Free Trial at www.barbers.com.my!\n\n#BarbersMY #BarbershopMalaysia #ZeroCommission #DuitNowQR #BarberOwner",
      },
      bm: {
        name: "Iklan #2: 0% Komisen",
        badge: "Iklan Pemasaran",
        summary: "Simpan 100% hasil jualan kedai anda — tanpa perkakasan mahal & tanpa komisen.",
        outroTitle: "Simpan 100% Hasil Guntingan",
        outroSub: "Yuran Bulanan Tetap • DuitNow QR Terus ke Kedai",
        outroCta: "Cuba di www.barbers.com.my",
        outroVoiceover:
          "Hentikan bayar komisen untuk pelanggan sendiri. Cuba percuma sekarang di w w w dot barbers dot com dot m y.",
        barCta: "0% Komisen • Duit Terus ke Kedai → www.barbers.com.my",
        socialCaption:
          "Kenapa perlu kongsi komisen setiap potongan dengan aplikasi pihak ketiga?\n\nDengan Barbers:\n- 0% komisen setiap tempahan\n- Pelanggan bayar terus Tunai atau DuitNow QR kedai anda\n- Tanpa perkakasan khas — guna telefon, iPad & Smart TV sedia ada\n- Laporan tutup kedai Tunai vs QR & komisen barber automatik\n\nCuba percuma 7 hari di www.barbers.com.my!\n\n#BarbersMY #BarbershopMalaysia #DuitNowQR #UsahawanBarber",
      },
      manglish: {
        name: "Ad #2: Zero Commission",
        badge: "Marketing Ad",
        summary: "Keep 100% of every haircut — flat fee, direct DuitNow QR.",
        outroTitle: "Keep 100% of Your Sales!",
        outroSub: "Flat Monthly Price • Zero Hardware • Direct DuitNow QR",
        outroCta: "Try Free at www.barbers.com.my",
        outroVoiceover:
          "Why give commission to apps when they are your customers? Try Barbers free at w w w dot barbers dot com dot m y.",
        barCta: "Keep 100% Sales • www.barbers.com.my",
        socialCaption:
          "Why let booking apps take percentage from every haircut?\n\nWith Barbers:\n- 0% commission per booking\n- Customer pay direct Cash or your own DuitNow QR\n- Zero hardware needed\n- Daily Cash vs QR & barber commission report ready\n\nTry 7 days free at www.barbers.com.my!\n\n#BarbersMY #BarbershopMalaysia #ZeroCommission #DuitNowQR",
      },
    },
    scenes: [
      {
        image: "/demo/01-home.png",
        hotspotX: "50%",
        hotspotY: "46%",
        copy: {
          en: {
            tag: "ZERO HARDWARE",
            title: "Save Thousands on Hardware",
            sub: "No proprietary POS tablets or TV boxes — just any web browser.",
            voiceover:
              "Stop paying thousands for P O S tablets and T V boxes. Barbers runs smoothly on the phones, iPads, and Smart T Vs you already own.",
          },
          bm: {
            tag: "TANPA PERKAKASAN",
            title: "Jimat Ribuan Ringgit Perkakasan",
            sub: "Tak perlu beli tablet POS atau kotak TV khas — guna pelayar web sahaja.",
            voiceover:
              "Tak perlu habiskan ribuan ringgit untuk tablet P O S khas. Barbers berfungsi terus pada telefon, iPad, dan Smart T V sedia ada.",
          },
          manglish: {
            tag: "ZERO HARDWARE",
            title: "Save Thousands on Hardware",
            sub: "No need buy POS tablet or TV box — open in any browser.",
            voiceover:
              "Save your money boss! No need buy expensive P O S tablet or T V box — use what you already have.",
          },
        },
      },
      {
        image: "/demo/05-console.png",
        hotspotX: "65%",
        hotspotY: "42%",
        copy: {
          en: {
            tag: "0% COMMISSION",
            title: "Direct Cash & DuitNow QR Checkout",
            sub: "Every ringgit goes straight to your shop bank account.",
            voiceover:
              "Customers pay you directly by cash or your own DuitNow Q R code, so you keep one hundred percent of every haircut.",
          },
          bm: {
            tag: "0% KOMISEN",
            title: "Bayaran Terus Tunai & DuitNow QR",
            sub: "Setiap ringgit masuk terus ke akaun bank kedai anda.",
            voiceover:
              "Pelanggan bayar terus melalui tunai atau DuitNow Q R anda sendiri. Simpan seratus peratus hasil jualan kedai.",
          },
          manglish: {
            tag: "0% COMMISSION",
            title: "Direct Cash & Your Own DuitNow QR",
            sub: "Every ringgit goes straight into your own shop account.",
            voiceover:
              "Customer pay direct cash or scan your own DuitNow Q R — money goes straight to you, zero cut.",
          },
        },
      },
      {
        image: "/demo/06-owner-ranking.png",
        hotspotX: "52%",
        hotspotY: "40%",
        copy: {
          en: {
            tag: "CLOSING MADE EASY",
            title: "Auto Cash vs QR & Commission Report",
            sub: "See top barbers #1, #2, #3 & export end-of-day CSV or PDF.",
            voiceover:
              "At closing time, see exact cash versus Q R totals and calculate every barber's commission automatically.",
          },
          bm: {
            tag: "TUTUP KEDAI MUDAH",
            title: "Laporan Tunai vs QR & Komisen Automatik",
            sub: "Lihat ranking barber #1, #2, #3 & eksport CSV atau PDF segera.",
            voiceover:
              "Masa tutup kedai, semak jumlah tunai dan Q R serta kira komisen setiap barber secara automatik dalam satu klik.",
          },
          manglish: {
            tag: "EASY CLOSING",
            title: "Auto Cash vs QR & Commission Report",
            sub: "See #1/#2/#3 barber sales & export closing PDF in 1 click.",
            voiceover:
              "Closing time no more calculator headache! Cash versus Q R and barber commission all calculated for you.",
          },
        },
      },
      {
        image: "/demo/07-billing.png",
        hotspotX: "50%",
        hotspotY: "50%",
        copy: {
          en: {
            tag: "FLAT MONTHLY PLAN",
            title: "Simple ToyyibPay FPX Billing",
            sub: "Starter RM 49 • Pro RM 99 • Enterprise RM 199 — no hidden fees.",
            voiceover:
              "One simple flat monthly fee with no hidden charges, paid securely via Malaysian ToyyibPay F P X.",
          },
          bm: {
            tag: "YURAN TETAP BULANAN",
            title: "Pembayaran Mudah ToyyibPay FPX",
            sub: "Starter RM 49 • Pro RM 99 • Enterprise RM 199 — tiada caj tersembunyi.",
            voiceover:
              "Satu yuran bulanan tetap tanpa caj tersembunyi, dibayar dengan selamat melalui ToyyibPay F P X Malaysia.",
          },
          manglish: {
            tag: "FLAT FEE",
            title: "Simple Monthly ToyyibPay FPX",
            sub: "Starter RM 49 • Pro RM 99 • Enterprise RM 199 — no hidden charge.",
            voiceover:
              "Flat monthly price only, no hidden fee, pay direct using ToyyibPay F P X online banking.",
          },
        },
      },
    ],
  },
  {
    id: "auto-reminders",
    meta: {
      en: {
        name: "Ad #3: Stop No-Shows",
        badge: "Marketing Ad",
        summary: "Fill empty chairs with 3h/1h/30m booking reminders & monthly win-back messages.",
        outroTitle: "Keep Every Chair Full",
        outroSub: "Automated Reminders + AI WhatsApp Promos • Pro Plan",
        outroCta: "Try Pro Free at www.barbers.com.my",
        outroVoiceover:
          "Stop empty chairs and bring regulars back automatically. Start your free trial at w w w dot barbers dot com dot m y.",
        barCta: "Stop No-Shows • Try Free → www.barbers.com.my",
        socialCaption:
          "Tired of customers booking a slot and not showing up? Or regulars forgetting it's time for a fresh cut?\n\nBarbers automatically sends:\n- 3-hour, 1-hour & 30-minute pre-booking reminders\n- Monthly 'hair getting long enough' win-back alerts\n- AI-drafted Raya / Payday WhatsApp promo messages (EN / BM / Manglish)\n\nKeep every chair full! Try 7 days free at www.barbers.com.my.\n\n#BarbersMY #BarbershopMalaysia #BarberMarketing #NoMoreNoShows",
      },
      bm: {
        name: "Iklan #3: Elak No-Show",
        badge: "Iklan Pemasaran",
        summary: "Elakkan kerusi kosong dengan peringatan 3j/1j/30m & mesej bulanan automatik.",
        outroTitle: "Pastikan Kerusi Sentiasa Penuh",
        outroSub: "Peringatan Automatik + Draf Promo WhatsApp AI",
        outroCta: "Cuba di www.barbers.com.my",
        outroVoiceover:
          "Kurangkan no-show dan tarik pelanggan tetap kembali secara automatik. Cuba percuma di w w w dot barbers dot com dot m y.",
        barCta: "Elak Kerusi Kosong → www.barbers.com.my",
        socialCaption:
          "Penat pelanggan tempah tapi tak datang? Atau pelanggan tetap lupa rambut dah panjang?\n\nBarbers hantar secara automatik:\n- Peringatan 3 jam, 1 jam & 30 minit sebelum slot\n- Mesej bulanan 'rambut dah panjang' untuk tarik pelanggan kembali\n- Draf promo WhatsApp AI (BM / EN / Manglish)\n\nCuba percuma 7 hari di www.barbers.com.my!\n\n#BarbersMY #BarbershopMalaysia #PemasaranBarber #SistemBarbershop",
      },
      manglish: {
        name: "Ad #3: Stop No-Shows",
        badge: "Marketing Ad",
        summary: "3h/1h/30m reminders + 30-day 'hair long already' auto messages.",
        outroTitle: "Keep Every Chair Full Lah!",
        outroSub: "Auto Reminders + AI WhatsApp Promo Drafts",
        outroCta: "Try Free at www.barbers.com.my",
        outroVoiceover:
          "Stop no-shows and bring regulars back on autopilot. Try free seven days at w w w dot barbers dot com dot m y.",
        barCta: "Stop No-Shows • www.barbers.com.my",
        socialCaption:
          "Always got customer book slot then ghost? Or regular forget to come back?\n\nBarbers sends automatically:\n- 3h, 1h & 30m reminders before booking\n- 30-day 'hair getting long enough!' win-back message\n- AI WhatsApp promo drafts (Manglish / BM / EN)\n\nTry 7 days free at www.barbers.com.my!\n\n#BarbersMY #BarbershopMalaysia #BarberLifeMY",
      },
    },
    scenes: [
      {
        image: "/demo/03b-booking-form.png",
        hotspotX: "72%",
        hotspotY: "20%",
        copy: {
          en: {
            tag: "AUTO REMINDERS",
            title: "3h, 1h & 30m Pre-Book Alerts",
            sub: "Customers always show up on time with built-in grace period tracking.",
            voiceover:
              "Every pre-booking automatically sends reminders three hours, one hour, and thirty minutes before the appointment.",
          },
          bm: {
            tag: "PERINGATAN AUTOMATIK",
            title: "Notifikasi 3j, 1j & 30m Sebelum Slot",
            sub: "Pelanggan sentiasa hadir tepat masa bersama tempoh bertenang.",
            voiceover:
              "Setiap tempahan akan menerima peringatan automatik tiga jam, satu jam, dan tiga puluh minit sebelum masa gunting.",
          },
          manglish: {
            tag: "AUTO REMINDERS",
            title: "3h, 1h & 30m Reminder Alerts",
            sub: "Customer won't forget slot — plus grace period built in.",
            voiceover:
              "Every pre-book auto reminds your customer three hours, one hour, and thirty minutes before they come.",
          },
        },
      },
      {
        image: "/demo/05-console.png",
        hotspotX: "35%",
        hotspotY: "65%",
        copy: {
          en: {
            tag: "ANTI-NO-SHOW CONTROL",
            title: "Release Late Slots in One Tap",
            sub: "Track repeat no-shows & prevent double-booking conflicts automatically.",
            voiceover:
              "If someone is late past your grace period, mark no-show in one tap and release the chair straight to walk-ins.",
          },
          bm: {
            tag: "KAWALAN NO-SHOW",
            title: "Lepaskan Slot Lewat Dengan 1 Klik",
            sub: "Rekod pelanggan no-show & halang tempahan bertindih secara automatik.",
            voiceover:
              "Jika pelanggan lewat melebihi tempoh bertenang, tandakan no-show dengan satu klik dan buka semula kerusi untuk walk-in.",
          },
          manglish: {
            tag: "NO-SHOW PROTECTION",
            title: "Release Late Slot in 1 Tap",
            sub: "Auto track no-show history & zero double-booking clash.",
            voiceover:
              "If customer late past grace time, one tap release chair straight to waiting walk-in customers.",
          },
        },
      },
      {
        image: "/demo/06-owner-ranking.png",
        hotspotX: "78%",
        hotspotY: "25%",
        copy: {
          en: {
            tag: "WIN BACK REGULARS",
            title: "30-Day 'Hair Getting Long' Alerts",
            sub: "Plus AI-drafted Raya & Payday WhatsApp promos in EN, BM & Manglish.",
            voiceover:
              "Haven't seen a regular for a month? Send automatic hair-getting-long reminders and A I drafted WhatsApp promos to bring them right back.",
          },
          bm: {
            tag: "TARIK PELANGGAN KEMBALI",
            title: "Peringatan 30 Hari 'Rambut Dah Panjang'",
            sub: "Lengkap draf promo Raya & Hari Gaji AI dalam BM, EN & Manglish.",
            voiceover:
              "Pelanggan sebulan tak datang? Hantar peringatan automatik dan draf promosi WhatsApp A I supaya mereka terus tempah semula.",
          },
          manglish: {
            tag: "BRING REGULARS BACK",
            title: "30-Day 'Hair Long Already' Alert",
            sub: "Plus AI-drafted Raya & Payday WhatsApp promos ready to send.",
            voiceover:
              "One month didn't see your regular? Auto send friendly hair-getting-long reminder and A I WhatsApp promo to pull them back.",
          },
        },
      },
      {
        image: "/demo/04-display.png",
        hotspotX: "30%",
        hotspotY: "38%",
        copy: {
          en: {
            tag: "BUSIER EVERY WEEK",
            title: "Full Chairs, Happier Customers",
            sub: "Run smarter with live TV queue display & instant repeat booking.",
            voiceover:
              "Keep your chairs busy every single week with Barbers, the smart system built for modern barbershops.",
          },
          bm: {
            tag: "LEBIH RAMAI PELANGGAN",
            title: "Kerusi Penuh, Pelanggan Puas Hati",
            sub: "Urus kedai lebih teratur dengan papan TV lobi & tempahan ulangan mudah.",
            voiceover:
              "Pastikan kerusi kedai anda sentiasa penuh setiap minggu dengan Barbers, sistem pintar untuk barbershop moden.",
          },
          manglish: {
            tag: "FULL CHAIRS DAILY",
            title: "Full Chairs, Zero Headache",
            sub: "Keep regulars coming back with live queue & easy re-booking.",
            voiceover:
              "Keep your barbershop chairs full every week with Barbers, built to help you earn more easily.",
          },
        },
      },
    ],
  },
];
