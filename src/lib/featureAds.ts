import type { AdLang } from "./adCampaigns";

export interface FeatureAdCopy {
  badge: string;
  headline: string;
  subline: string;
  bullets: [string, string, string];
  caption: string;
}

export interface FeatureAdItem {
  id: string;
  num: string;
  image: string;
  copy: Record<AdLang, FeatureAdCopy>;
}

export const FEATURE_ADS: FeatureAdItem[] = [
  {
    id: "qr-walkin-queue",
    num: "01",
    image: "/demo/03-checkin.png",
    copy: {
      en: {
        badge: "FEATURE 01 • QR WALK-IN QUEUE",
        headline: "Customers Scan Door QR & Join Queue in 10 Seconds",
        subline: "Zero app download. Live Available & Busy barber status on their phone.",
        bullets: [
          "Print Counter QR straight from your dashboard",
          "Shows live wait time & queue position automatically",
          "Works on any iPhone, Android, or tablet browser",
        ],
        caption:
          "Stop writing names on paper or losing walk-ins!\n\nWith Barbers, customers scan your door QR, see which barber is Available or Busy, and get a live queue ticket on their phone in 10 seconds.\n\nTry 7 days free at www.barbers.com.my\n\n#Barbers #BarbershopQueue #WalkInQR #BarbershopSoftware #BarberLife",
      },
      bm: {
        badge: "CIRI 01 • GILIRAN QR WALK-IN",
        headline: "Pelanggan Imbas QR Pintu & Masuk Giliran dalam 10 Saat",
        subline: "Tak perlu muat turun aplikasi. Status barber Tersedia & Sibuk terus di telefon.",
        bullets: [
          "Cetak QR Kaunter terus dari konsol anda",
          "Papar anggaran masa tunggu & nombor giliran secara langsung",
          "Berfungsi di mana-mana pelayar iPhone & Android",
        ],
        caption:
          "Berhenti tulis nama atas kertas!\n\nDengan Barbers, pelanggan imbas QR pintu, terus nampak barber mana yang Tersedia atau Sibuk, dan dapat tiket giliran di telefon dalam 10 saat.\n\nCuba percuma 7 hari di www.barbers.com.my\n\n#Barbers #BarbershopMalaysia #SistemGiliran #KedaiGuntingRambut",
      },
      manglish: {
        badge: "FEATURE 01 • QR WALK-IN QUEUE",
        headline: "Customer Scan QR & Join Queue in 10 Seconds!",
        subline: "No need download app. Straightaway see which barber free or busy.",
        bullets: [
          "Print Counter QR directly from your admin console",
          "Auto-shows live queue position & waiting minutes",
          "Works on any iPhone or Android browser",
        ],
        caption:
          "Still writing customer names on paper? Upgrade lah boss!\n\nCustomer scan your door QR, see who is Available or Busy, and get their live queue ticket in 10 seconds.\n\nTry 7 days free at www.barbers.com.my!\n\n#Barbers #BarbershopMY #BarberLife #QueueQR",
      },
    },
  },
  {
    id: "tv-queue-board",
    num: "02",
    image: "/demo/04-display.png",
    copy: {
      en: {
        badge: "FEATURE 02 • LOBBY TV QUEUE BOARD",
        headline: "Turn Any Smart TV Into a Live Queue & Music Board",
        subline: "Animated Now Calling banner, bell chime, voice call-out & YouTube ambience.",
        bullets: [
          "Auto-announces ticket number, customer name & barber chair",
          "Lowers shop YouTube music 50% automatically during call-out",
          "Runs on any Smart TV browser — zero extra TV box needed",
        ],
        caption:
          "Make your waiting area look like a flagship barbershop!\n\nOpen Barbers TV Queue Board on any Smart TV: live barber chairs, Up Next list, voice call-out with chime, and YouTube background music.\n\nTry 7 days free at www.barbers.com.my\n\n#Barbers #TVQueueBoard #BarbershopDesign #SmartBarber",
      },
      bm: {
        badge: "CIRI 02 • PAPAN TV GILIRAN LOBI",
        headline: "Tukar Mana-Mana Smart TV Jadi Papan Giliran & Muzik",
        subline: "Sepanduk Panggilan beranimasi, bunyi loceng, suara panggilan & muzik YouTube.",
        bullets: [
          "Sebut nombor tiket, nama pelanggan & kerusi barber automatik",
          "Perlahankan muzik YouTube 50% secara automatik semasa panggilan",
          "Buka di pelayar Smart TV — tanpa beli kotak TV tambahan",
        ],
        caption:
          "Naikkan imej ruang menunggu barbershop anda!\n\nPapan TV Barbers papar status kerusi langsung, senarai Up Next, panggilan suara dengan loceng & muzik YouTube kedai.\n\nCuba percuma 7 hari di www.barbers.com.my\n\n#Barbers #BarbershopMalaysia #PapanTV #SistemBarbershop",
      },
      manglish: {
        badge: "FEATURE 02 • LOBBY TV QUEUE BOARD",
        headline: "Any Smart TV Becomes a Pro Queue Board + Music!",
        subline: "Animated Now Calling banner, bell ding, voice call-out & YouTube songs.",
        bullets: [
          "Voice calls out ticket number, customer name & barber chair",
          "YouTube music auto-lowers 50% when calling next customer",
          "Zero TV box needed — just open Smart TV browser",
        ],
        caption:
          "Confirm customers impressed when they sit in your waiting area!\n\nLive barber chairs, animated Now Calling banner, voice call-out with ding sound, and YouTube ambience — all on your existing Smart TV.\n\nTry 7 days free at www.barbers.com.my!\n\n#Barbers #TVBoard #BarbershopMY",
      },
    },
  },
  {
    id: "duitnow-pos-commission",
    num: "03",
    image: "/demo/05-console.png",
    copy: {
      en: {
        badge: "FEATURE 03 • CASH & DUITNOW QR POS + COMMISSION",
        headline: "Track Cash vs DuitNow QR & Barber Commissions Live",
        subline: "Set each barber's commission % once — see daily payout & shop net profit.",
        bullets: [
          "0% transaction cut taken by Barbers — 100% goes to your shop",
          "Custom commission % per barber (e.g. 50% / 60%)",
          "Instant Cash vs DuitNow QR split at closing time",
        ],
        caption:
          "Stop calculating barber commissions manually on WhatsApp every night!\n\nSet each barber's commission % in Barbers and get instant daily Cash vs DuitNow QR totals, barber payouts, and shop net profit.\n\nTry 7 days free at www.barbers.com.my\n\n#Barbers #BarberPOS #DuitNowQR #BarberCommission",
      },
      bm: {
        badge: "CIRI 03 • POS TUNAI / DUITNOW QR & KOMISEN",
        headline: "Jejak Jualan Tunai vs DuitNow QR & Komisen Barber Secara Langsung",
        subline: "Tetapkan % komisen setiap barber — lihat bayaran barber & untung bersih kedai.",
        bullets: [
          "0% caj transaksi diambil — 100% masuk ke kedai anda",
          "Peratus komisen berbeza mengikut setiap barber",
          "Pecahan Tunai vs DuitNow QR automatik waktu tutup kedai",
        ],
        caption:
          "Tak perlu kira komisen barber guna kalkulator setiap malam!\n\nTetapkan % komisen setiap barber di Barbers dan lihat jumlah Tunai vs DuitNow QR, bayaran barber & untung bersih kedai secara automatik.\n\nCuba percuma 7 hari di www.barbers.com.my\n\n#Barbers #DuitNowQR #KomisenBarber #SistemPOS",
      },
      manglish: {
        badge: "FEATURE 03 • CASH / QR POS & COMMISSION",
        headline: "Auto-Calculate Barber Commission & Cash vs QR Sales!",
        subline: "Set commission % per barber once — zero manual night-closing math.",
        bullets: [
          "0% commission taken by Barbers — 100% money goes to your shop",
          "Custom % per barber (50%, 60%, anything you set)",
          "Instant daily Cash vs DuitNow QR + Shop Net Profit",
        ],
        caption:
          "Every night headache counting Cash vs QR and barber commission?\n\nBarbers calculates every barber's payout and your shop net profit automatically!\n\nTry 7 days free at www.barbers.com.my\n\n#Barbers #DuitNowQR #BarberPOS",
      },
    },
  },
  {
    id: "ai-style-recommender",
    num: "04",
    image: "/demo/03b-booking-form.png",
    copy: {
      en: {
        badge: "FEATURE 04 • AI STYLE & BEARD RECOMMENDER",
        headline: "Customers Get AI Haircut Ideas Before Sitting in the Chair",
        subline: "Matches face shape & hair type with reference photos & barber instructions.",
        bullets: [
          "6 tailored styles per face shape with tap-to-enlarge photos",
          "Customers can upload a selfie or reference photo",
          "Style note attaches directly to the barber's Floor card",
        ],
        caption:
          "\"Boss, cut anything nice lah\" — solved by AI!\n\nCustomers pick their face shape & hair type on check-in, preview haircut reference photos, and send exact instructions straight to the barber's screen.\n\nTry 7 days free at www.barbers.com.my\n\n#Barbers #AIBarber #HaircutIdeas #BarbershopAI",
      },
      bm: {
        badge: "CIRI 04 • CADANGAN GAYA RAMBUT AI",
        headline: "Pelanggan Dapat Cadangan Gaya AI Sebelum Duduk di Kerusi",
        subline: "Padankan bentuk muka & jenis rambut dengan gambar rujukan & nota barber.",
        bullets: [
          "6 gaya khas ikut bentuk muka dengan gambar boleh dibesarkan",
          "Pelanggan boleh muat naik swafoto atau gambar rujukan",
          "Nota gaya dihantar terus ke kad kerja barber",
        ],
        caption:
          "\"Bang, potong je mana yang sesuai\" — kini diselesaikan oleh AI!\n\nPelanggan pilih bentuk muka & jenis rambut, lihat gambar rujukan gaya, dan nota terus masuk ke skrin barber.\n\nCuba percuma 7 hari di www.barbers.com.my\n\n#Barbers #AIBarber #GayaRambut #BarbershopMalaysia",
      },
      manglish: {
        badge: "FEATURE 04 • AI STYLE RECOMMENDER",
        headline: "Customer Don't Know What Cut? AI Recommends With Photo!",
        subline: "Picks 6 cuts matching face shape & hair type + sends note straight to barber.",
        bullets: [
          "6 distinct styles with tap-to-enlarge haircut photos",
          "Optional selfie upload for even better suggestions",
          "Barber sees exact cut & beard note on their screen",
        ],
        caption:
          "When customer says \"potong macam biasa tapi nak nampak kemas\" — let AI handle!\n\nCustomer picks face shape, previews 6 haircut photos, and sends the note straight to your barber.\n\nTry 7 days free at www.barbers.com.my!\n\n#Barbers #AIBarber #BarbershopMY",
      },
    },
  },
  {
    id: "ai-zero-wait-peak",
    num: "05",
    image: "/demo/03-checkin.png",
    copy: {
      en: {
        badge: "FEATURE 05 • AI ZERO-WAIT & PEAK ADVISOR",
        headline: "Never Lose Walk-Ins to Long Waits Again",
        subline: "AI spots open chairs for zero wait & learns your shop's quiet vs peak hours.",
        bullets: [
          "Prompts customers to switch to an available barber for 0 wait",
          "Shows quiet hours (<10m wait) to spread out walk-in traffic",
          "Alerts owners in the Console when peak rush hours hit",
        ],
        caption:
          "Customers walking away because their favourite barber has 3 ahead?\n\nBarbers AI automatically suggests an open barber for zero wait, and learns your shop's peak vs quiet hours!\n\nTry 7 days free at www.barbers.com.my\n\n#Barbers #AIZeroWait #BarbershopManagement",
      },
      bm: {
        badge: "CIRI 05 • AI TANPA TUNGGU & WAKTU PUNCAK",
        headline: "Jangan Lagi Kehilangan Pelanggan Kerana Giliran Panjang",
        subline: "AI cadang barber yang kosong serta-merta & kesan waktu tenang kedai anda.",
        bullets: [
          "Cadangkan tukar ke barber tersedia untuk 0 masa menunggu",
          "Tunjuk waktu tenang (<10m tunggu) kepada pelanggan walk-in",
          "Beri amaran waktu puncak kepada pemilik di dalam Konsol",
        ],
        caption:
          "Pelanggan balik sebab barber pilihan ada 3 orang beratur?\n\nAI Barbers cadangkan barber yang sedang kosong serta-merta & analisa waktu puncak kedai anda!\n\nCuba percuma 7 hari di www.barbers.com.my\n\n#Barbers #AIKedaiGunting #BarbershopMalaysia",
      },
      manglish: {
        badge: "FEATURE 05 • AI ZERO-WAIT & PEAK ADVISOR",
        headline: "Stop Losing Walk-Ins When 1 Barber Is Busy!",
        subline: "AI suggests switching to an open barber right now for zero wait.",
        bullets: [
          "1-tap prompt to switch to an available barber immediately",
          "Shows quiet hours (<10m wait) based on your past 60 days",
          "Gives Peak Rush Alerts to owners in the Console",
        ],
        caption:
          "Don't let walk-in customers walk out!\n\nIf Barber A is busy, AI gently prompts the customer: \"Barber B is open right now — switch for zero wait?\"\n\nTry 7 days free at www.barbers.com.my!\n\n#Barbers #BarbershopAI #ZeroWait",
      },
    },
  },
  {
    id: "returning-autofill",
    num: "06",
    image: "/demo/03b-booking-form.png",
    copy: {
      en: {
        badge: "FEATURE 06 • RETURNING CUSTOMER AUTO-FILL",
        headline: "Regulars Check In With 1 Tap Using Their Phone Number",
        subline: "Auto-fills their name and recalls their usual haircut & preferred barber.",
        bullets: [
          "Detects returning guests automatically by phone number",
          "Shows visit count & 1-tap \"Use Usual & Barber\" button",
          "Faster check-in at the door — zero repeated typing",
        ],
        caption:
          "Make your regular customers feel like VIPs!\n\nWhen they enter their phone number, Barbers welcomes them back, fills their name, and lets them pick their usual cut & barber in 1 tap.\n\nTry 7 days free at www.barbers.com.my\n\n#Barbers #CustomerExperience #BarbershopTech",
      },
      bm: {
        badge: "CIRI 06 • AUTO-ISI PELANGGAN TETAP",
        headline: "Pelanggan Tetap Daftar Masuk dengan 1 Klik Guna Nombor Telefon",
        subline: "Auto-isi nama dan ingat servis serta barber kegemaran mereka.",
        bullets: [
          "Kesan pelanggan berulang secara automatik melalui telefon",
          "Papar jumlah lawatan & butang 1-klik \"Guna Servis Biasa\"",
          "Daftar masuk lebih pantas di pintu tanpa taip berulang",
        ],
        caption:
          "Buat pelanggan tetap rasa seperti VIP!\n\nMasukkan nombor telefon sahaja, Barbers terus auto-isi nama dan cadangkan servis serta barber biasa mereka dengan 1 klik.\n\nCuba percuma 7 hari di www.barbers.com.my\n\n#Barbers #PelangganTetap #BarbershopMalaysia",
      },
      manglish: {
        badge: "FEATURE 06 • 1-TAP REGULAR AUTO-FILL",
        headline: "Regular Customers Check In With Just 1 Tap!",
        subline: "Type phone number -> auto-fills name + usual haircut & barber.",
        bullets: [
          "Auto-detects returning customers by phone number",
          "1-tap \"Use Usual & Barber\" button for instant check-in",
          "Works on every plan with zero extra setup",
        ],
        caption:
          "Your regulars don't need to re-type everything every month!\n\nType phone number -> Barbers greets them by name and fills their usual cut & barber in 1 tap.\n\nTry 7 days free at www.barbers.com.my!\n\n#Barbers #BarberLifeMY",
      },
    },
  },
  {
    id: "digital-loyalty-card",
    num: "07",
    image: "/demo/03b-booking-form.png",
    copy: {
      en: {
        badge: "FEATURE 07 • DIGITAL LOYALTY STAMP CARD",
        headline: "Digital Stamp Card — No Paper Cards to Lose",
        subline: "Auto-detects stamps by phone number and unlocks rewards on check-in.",
        bullets: [
          "Owner controls ON/OFF, required stamps & RM reward",
          "Customers see live stamp progress right on the check-in page",
          "One-tap reward redemption deducts automatically at checkout",
        ],
        caption:
          "Paper chop cards always get lost in wallets!\n\nBarbers tracks loyalty stamps automatically by phone number and lets customers redeem rewards in 1 tap.\n\nTry 7 days free at www.barbers.com.my\n\n#Barbers #LoyaltyCard #BarbershopRetention",
      },
      bm: {
        badge: "CIRI 07 • KAD KESETIAAN DIGITAL",
        headline: "Kad Cop Digital — Tiada Lagi Kad Kertas yang Hilang",
        subline: "Kesan cop automatik ikut nombor telefon & buka ganjaran semasa daftar masuk.",
        bullets: [
          "Pemilik kawal suis ON/OFF, jumlah cop & nilai ganjaran RM",
          "Pelanggan lihat baki cop terus di halaman daftar masuk",
          "Tebus ganjaran 1-klik ditolak automatik di kaunter bayaran",
        ],
        caption:
          "Kad cop kertas selalu hilang dalam dompet pelanggan?\n\nGuna Kad Kesetiaan Digital Barbers — kesan cop automatik ikut nombor telefon dan tebus ganjaran dengan 1 klik!\n\nCuba percuma 7 hari di www.barbers.com.my\n\n#Barbers #KadKesetiaan #BarbershopMalaysia",
      },
      manglish: {
        badge: "FEATURE 07 • DIGITAL LOYALTY STAMP CARD",
        headline: "No More Paper Chop Cards! Auto-Detect by Phone",
        subline: "Owner sets stamp target & RM discount — customer sees live stamps.",
        bullets: [
          "Auto-detects stamps when customer types their phone",
          "Owner sets stamps needed (e.g. 5 cuts) & RM reward",
          "Discount applies automatically at barber checkout",
        ],
        caption:
          "Paper loyalty cards always missing when customer comes back!\n\nBarbers digital stamp card auto-detects by phone number and unlocks their reward automatically.\n\nTry 7 days free at www.barbers.com.my!\n\n#Barbers #LoyaltyCard #BarbershopMY",
      },
    },
  },
  {
    id: "turn-chime-whatsapp",
    num: "08",
    image: "/demo/03-checkin.png",
    copy: {
      en: {
        badge: "FEATURE 08 • TURN CHIME, PROGRESS BAR & WHATSAPP SAVE",
        headline: "Customers Wait Outside & Get Phone Alerts When It's Their Turn",
        subline: "3-step live progress bar, phone chime + vibration & 1-tap Save to WhatsApp.",
        bullets: [
          "Visual step bar: In Queue -> Up Next -> In Chair",
          "Phone chimes & vibrates automatically when Up Next or Called",
          "1-tap Save Ticket to WhatsApp so they never lose their link",
        ],
        caption:
          "Crowded waiting area? Let customers grab a drink nearby!\n\nTheir phone shows a live 3-step progress bar, chimes & vibrates when they're Up Next, and saves to WhatsApp in 1 tap.\n\nTry 7 days free at www.barbers.com.my\n\n#Barbers #QueueTracker #ZeroWait",
      },
      bm: {
        badge: "CIRI 08 • BUNYI GILIRAN & SIMPAN KE WHATSAPP",
        headline: "Pelanggan Boleh Tunggu di Luar & Terima Amaran Telefon Bila Tiba Giliran",
        subline: "Bar kemajuan 3 langkah, bunyi + getaran telefon & simpan tiket ke WhatsApp.",
        bullets: [
          "Paparan langkah langsung: Dalam Giliran -> Seterusnya -> Di Kerusi",
          "Telefon berbunyi & bergetar automatik apabila hampir giliran",
          "1-klik Simpan ke WhatsApp supaya pautan tiket tidak hilang",
        ],
        caption:
          "Ruang menunggu penuh? Pelanggan boleh minum kopi dulu di sebelah!\n\nTelefon mereka akan berbunyi & bergetar bila hampir giliran, lengkap dengan bar kemajuan & butang Simpan ke WhatsApp.\n\nCuba percuma 7 hari di www.barbers.com.my\n\n#Barbers #BarbershopMalaysia",
      },
      manglish: {
        badge: "FEATURE 08 • PHONE CHIME & SAVE TO WHATSAPP",
        headline: "Customers Can Lepak Outside — Phone Chimes When Up Next!",
        subline: "Live 3-step progress bar, phone vibrate + chime & 1-tap Save to WhatsApp.",
        bullets: [
          "Live bar: In Queue -> Up Next -> In Chair",
          "Phone chimes & vibrates when they're #1 or called",
          "1-tap Save to WhatsApp so ticket link never gets lost",
        ],
        caption:
          "Shop full? Let customers lepak at mamak next door!\n\nBarbers shows their live 3-step ticket progress, chimes & vibrates their phone when Up Next, and saves to WhatsApp in 1 tap.\n\nTry 7 days free at www.barbers.com.my!\n\n#Barbers #QueueSystem",
      },
    },
  },
  {
    id: "advance-prebooking",
    num: "09",
    image: "/demo/03b-booking-form.png",
    copy: {
      en: {
        badge: "FEATURE 09 • ADVANCE PRE-BOOKING + NO-SHOW GUARD",
        headline: "Fill Tomorrow's Slots & Block Repeat No-Shows Automatically",
        subline: "Conflict-proof time slots, 1-click No-Show & Call Next, plus repeat flags.",
        bullets: [
          "Automatically prevents double-booking the same barber slot",
          "1-click No-Show & Call Next advances the floor immediately",
          "Flags repeat no-show phone numbers on future bookings",
        ],
        caption:
          "Stop double-bookings and no-show headaches!\n\nBarbers locks booked time slots per barber, flags repeat no-shows by phone number, and lets barbers mark No-Show & Call Next in 1 tap.\n\nTry 7 days free at www.barbers.com.my\n\n#Barbers #BarberBooking #NoShowProtection",
      },
      bm: {
        badge: "CIRI 09 • TEMPAHAN AWAL & KAWALAN TIDAK HADIR",
        headline: "Penuhkan Slot Esok & Kesan Pelanggan Tidak Hadir Secara Automatik",
        subline: "Halang pertindihan slot, 1-klik Tidak Hadir & Panggil Seterusnya.",
        bullets: [
          "Elak tempahan bertindih pada slot masa barber yang sama",
          "1-klik Tidak Hadir & terus panggil pelanggan seterusnya",
          "Tanda amaran automatik pada nombor telefon yang kerap tidak hadir",
        ],
        caption:
          "Tiada lagi masalah tempahan bertindih atau pelanggan MIA!\n\nBarbers sekat slot bertindih automatik, tanda pelanggan yang kerap tidak hadir & panggil pelanggan seterusnya dengan 1 klik.\n\nCuba percuma 7 hari di www.barbers.com.my\n\n#Barbers #TempahanBarber #BarbershopMalaysia",
      },
      manglish: {
        badge: "FEATURE 09 • PRE-BOOKING & NO-SHOW GUARD",
        headline: "Zero Double-Booking + 1-Click No-Show & Call Next!",
        subline: "Locks booked barber slots & flags repeat MIA phone numbers.",
        bullets: [
          "Auto-blocks double booking on any barber's time slot",
          "1-click No-Show & Call Next keeps your chairs moving",
          "Flags repeat no-show customers automatically by phone",
        ],
        caption:
          "Hate when customer books slot then MIA? Or two customers book same time?\n\nBarbers prevents double-booking, flags repeat no-shows, and lets you mark No-Show & Call Next in 1 click.\n\nTry 7 days free at www.barbers.com.my!\n\n#Barbers #BarberBooking",
      },
    },
  },
  {
    id: "owner-ranking-reports",
    num: "10",
    image: "/demo/06-owner-ranking.png",
    copy: {
      en: {
        badge: "FEATURE 10 • OWNER SALES, RANKING & AI SUMMARY",
        headline: "See Top Barbers, Pace & Daily Profit — Locked by Owner PIN",
        subline: "Separate Staff & Owner PINs, CSV/PDF reports & AI Daily Closing Summary.",
        bullets: [
          "Ranks #1, #2 & #3 barbers by revenue and cuts",
          "Tracks each barber's average cut speed & break time",
          "One-click AI Closing Summary sent to WhatsApp or Email",
        ],
        caption:
          "Know your exact numbers even when you're not at the shop!\n\nUnlock Owner-only reports with your PIN: #1 Top Barber ranking, commission payouts, cut-speed trends & AI Daily Closing Summary.\n\nTry 7 days free at www.barbers.com.my\n\n#Barbers #BarbershopOwner #SalesDashboard",
      },
      bm: {
        badge: "CIRI 10 • LAPORAN PEMILIK, RANKING & RINGKASAN AI",
        headline: "Pantau Barber Terbaik, Kelajuan & Untung Harian — Dikunci PIN Pemilik",
        subline: "PIN Staf & Pemilik berasingan, eksport CSV/PDF & Ringkasan Penutupan AI.",
        bullets: [
          "Ranking automatik barber #1, #2 & #3 mengikut jualan",
          "Jejak purata masa gunting & masa rehat setiap barber",
          "Ringkasan Penutupan Harian AI terus ke WhatsApp atau Emel",
        ],
        caption:
          "Tahu prestasi kedai walaupun anda tiada di kedai!\n\nBuka laporan khas Pemilik dengan PIN: ranking barber terbaik, kiraan komisen, kelajuan gunting & Ringkasan Penutupan AI.\n\nCuba percuma 7 hari di www.barbers.com.my\n\n#Barbers #PemilikBarbershop #LaporanJualan",
      },
      manglish: {
        badge: "FEATURE 10 • OWNER REPORTS & AI SUMMARY",
        headline: "Check Top Barbers, Cut Speed & Profit — Owner PIN Only!",
        subline: "Staff can't see monthly totals. Get AI Daily Summary at closing.",
        bullets: [
          "Ranks #1, #2, #3 top barbers & monthly revenue",
          "Tracks barber break duration & cutting speed improvements",
          "1-click AI Closing Summary to WhatsApp or Email",
        ],
        caption:
          "Not in the shop today? No problem!\n\nOwner PIN unlocks full monthly revenue, barber rankings, commission payouts, and an AI Daily Closing Summary.\n\nTry 7 days free at www.barbers.com.my!\n\n#Barbers #BarbershopOwner",
      },
    },
  },
  {
    id: "trilingual-ui",
    num: "11",
    image: "/demo/03-checkin.png",
    copy: {
      en: {
        badge: "FEATURE 11 • EN / BM / TAMIL INSTANT SWITCH",
        headline: "Built for Every Customer: English, Bahasa Melayu & Tamil",
        subline: "Customers pick their preferred language on QR scan — Console & Board adapt too.",
        bullets: [
          "Instant toggle between EN, BM & தமிழ் at the top bar",
          "QR scan popup lets walk-ins pick their language immediately",
          "Services, categories & queue status translate cleanly",
        ],
        caption:
          "Serve every customer comfortably in English, Bahasa Melayu, or Tamil!\n\nWhen customers scan your Counter QR, they can switch languages in 1 tap.\n\nTry 7 days free at www.barbers.com.my\n\n#Barbers #Multilingual #BarbershopMalaysia",
      },
      bm: {
        badge: "CIRI 11 • TUKAR BAHASA EN / BM / TAMIL",
        headline: "Mesra Semua Pelanggan: Inggeris, Bahasa Melayu & Tamil",
        subline: "Pelanggan pilih bahasa semasa imbas QR — Konsol & Papan TV turut bertukar.",
        bullets: [
          "Butang tukar pantas antara EN, BM & தமிழ் di bahagian atas",
          "Pop-up imbasan QR membolehkan pelanggan pilih bahasa serta-merta",
          "Nama servis, kategori & status giliran diterjemah dengan kemas",
        ],
        caption:
          "Layan setiap pelanggan dalam Bahasa Melayu, Inggeris atau Tamil!\n\nImbas QR kaunter sahaja, pelanggan terus boleh pilih bahasa pilihan mereka.\n\nCuba percuma 7 hari di www.barbers.com.my\n\n#Barbers #BarbershopMalaysia #MesraPelanggan",
      },
      manglish: {
        badge: "FEATURE 11 • EN / BM / TAMIL LANGUAGE TOGGLE",
        headline: "1-Tap Language Switch: English, BM & Tamil Built-In!",
        subline: "QR scan popup lets every customer pick EN, BM, or தமிழ் immediately.",
        bullets: [
          "Top-bar toggle switches whole check-in & console instantly",
          "QR scan greeting asks customer's preferred language",
          "All services, categories & live queue status translated",
        ],
        caption:
          "Any customer walks in — Malay, English, or Tamil — all can use effortlessly!\n\n1-tap EN / BM / தமிழ் toggle built right into Barbers.\n\nTry 7 days free at www.barbers.com.my!\n\n#Barbers #BarbershopMY",
      },
    },
  },
  {
    id: "enterprise-5-branches",
    num: "12",
    image: "/demo/02-onboarding.png",
    copy: {
      en: {
        badge: "FEATURE 12 • ENTERPRISE MULTI-BRANCH (UP TO 5 STORES)",
        headline: "Run Up to 5 Barbershop Branches Under 1 Subscription",
        subline: "Separate URL, Counter QR, barbers & DuitNow QR per branch — unified overview.",
        bullets: [
          "Add up to 5 stores under 1 SSM at zero extra branch fee",
          "Switch between branches in 1 click from the Console",
          "Compare today & monthly revenue across every branch",
        ],
        caption:
          "Expanding to 2, 3, or 5 barbershop outlets?\n\nWith Barbers Enterprise, manage up to 5 branches under 1 subscription — each with its own booking link, QR, barbers & DuitNow QR.\n\nTry 7 days free at www.barbers.com.my\n\n#Barbers #MultiBranch #BarbershopEmpire",
      },
      bm: {
        badge: "CIRI 12 • ENTERPRISE SEHINGGA 5 CAWANGAN",
        headline: "Urus Sehingga 5 Cawangan Barbershop Di Bawah 1 Langganan",
        subline: "Link, QR kaunter, barber & DuitNow QR berasingan bagi setiap cawangan.",
        bullets: [
          "Tambah sehingga 5 kedai bawah 1 SSM tanpa caj tambahan",
          "Tukar antara cawangan dengan 1 klik di dalam Konsol",
          "Bandingkan jualan harian & bulanan setiap cawangan",
        ],
        caption:
          "Ada 2, 3, atau 5 cawangan barbershop?\n\nDengan pakej Enterprise Barbers, urus sehingga 5 cawangan di bawah 1 langganan — setiap kedai ada link, QR & DuitNow QR sendiri.\n\nCuba percuma 7 hari di www.barbers.com.my\n\n#Barbers #MultiCawangan #UsahawanBarber",
      },
      manglish: {
        badge: "FEATURE 12 • UP TO 5 BRANCHES (1 SUBSCRIPTION)",
        headline: "Got 2–5 Outlets? Manage All Branches in 1 Account!",
        subline: "Each branch gets own URL, QR & DuitNow QR — 1 flat Enterprise price.",
        bullets: [
          "Add up to 5 barbershop branches under 1 SSM",
          "1-click branch switcher right inside your Console",
          "See live queue & monthly sales for every outlet",
        ],
        caption:
          "Growing your barbershop brand to multiple outlets?\n\nBarbers Enterprise lets you run up to 5 branches under 1 subscription — no extra per-branch fee!\n\nTry 7 days free at www.barbers.com.my!\n\n#Barbers #MultiBranch #BarbershopMY",
      },
    },
  },
];
