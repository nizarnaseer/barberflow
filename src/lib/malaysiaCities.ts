export interface MalaysiaCitySeo {
  slug: string;
  city: string;
  state: string;
  region: "Central" | "Northern" | "Southern" | "East Coast" | "East Malaysia";
  areas: string;
}

export const MALAYSIA_BARBERSHOP_CITIES: MalaysiaCitySeo[] = [
  {
    slug: "kuala-lumpur",
    city: "Kuala Lumpur",
    state: "WP Kuala Lumpur",
    region: "Central",
    areas: "Bukit Bintang, Bangsar, Cheras, Setapak, Wangsa Maju, TTDI, Kepong",
  },
  {
    slug: "shah-alam",
    city: "Shah Alam",
    state: "Selangor",
    region: "Central",
    areas: "Seksyen 7, Seksyen 13, Setia Alam, Kota Kemuning, Bukit Jelutong",
  },
  {
    slug: "petaling-jaya",
    city: "Petaling Jaya",
    state: "Selangor",
    region: "Central",
    areas: "Damansara, SS2, Kelana Jaya, Kota Damansara, Ara Damansara",
  },
  {
    slug: "subang-jaya",
    city: "Subang Jaya",
    state: "Selangor",
    region: "Central",
    areas: "SS15, USJ, Sunway, Putra Heights, Batu Tiga",
  },
  {
    slug: "klang",
    city: "Klang",
    state: "Selangor",
    region: "Central",
    areas: "Bandar Botanic, Bukit Tinggi, Meru, Kapar, Klang Utama",
  },
  {
    slug: "puchong",
    city: "Puchong",
    state: "Selangor",
    region: "Central",
    areas: "Bandar Puteri, Puchong Jaya, Taman Kinrara, Putra Perdana",
  },
  {
    slug: "kajang",
    city: "Kajang & Bangi",
    state: "Selangor",
    region: "Central",
    areas: "Bandar Baru Bangi, Sungai Chua, Semenyih, Cheras Selatan",
  },
  {
    slug: "cyberjaya",
    city: "Cyberjaya & Putrajaya",
    state: "Selangor / WP Putrajaya",
    region: "Central",
    areas: "Cyberjaya CBD, Presint 8, Presint 15, Dengkil, Seri Kembangan",
  },
  {
    slug: "ipoh",
    city: "Ipoh",
    state: "Perak",
    region: "Northern",
    areas: "Greentown, Medan Ipoh, Tambun, Meru Raya, Bercham, Gunung Rapat",
  },
  {
    slug: "taiping",
    city: "Taiping",
    state: "Perak",
    region: "Northern",
    areas: "Kamunting, Simpang, Pokok Assam, Aulong, Taiping Town",
  },
  {
    slug: "penang",
    city: "Penang",
    state: "Pulau Pinang",
    region: "Northern",
    areas: "George Town, Bayan Lepas, Jelutong, Tanjung Tokong, Gelugor",
  },
  {
    slug: "butterworth",
    city: "Butterworth & Seberang Perai",
    state: "Pulau Pinang",
    region: "Northern",
    areas: "Raja Uda, Sunway Carnival, Bukit Mertajam, Perai, Kepala Batas",
  },
  {
    slug: "alor-setar",
    city: "Alor Setar",
    state: "Kedah",
    region: "Northern",
    areas: "Mergong, Shahab Perdana, Anak Bukit, Kuala Kedah, Jitra",
  },
  {
    slug: "sungai-petani",
    city: "Sungai Petani",
    state: "Kedah",
    region: "Northern",
    areas: "Laguna Merbok, Bandar Puteri Jaya, Amanjaya, Bakar Arang",
  },
  {
    slug: "johor-bahru",
    city: "Johor Bahru",
    state: "Johor",
    region: "Southern",
    areas: "Mount Austin, Larkin, Skudai, Tampoi, Bukit Indah, Permas Jaya",
  },
  {
    slug: "batu-pahat",
    city: "Batu Pahat",
    state: "Johor",
    region: "Southern",
    areas: "Taman Flora Utama, Parit Raja, Pura Kencana, Tongkang Pechah",
  },
  {
    slug: "melaka",
    city: "Melaka",
    state: "Melaka",
    region: "Southern",
    areas: "Ayer Keroh, Bandar Hilir, Kota Laksamana, Cheng, Bukit Beruang",
  },
  {
    slug: "seremban",
    city: "Seremban",
    state: "Negeri Sembilan",
    region: "Southern",
    areas: "Seremban 2, Senawang, Oakland, Ampangan, Nilai",
  },
  {
    slug: "kuantan",
    city: "Kuantan",
    state: "Pahang",
    region: "East Coast",
    areas: "Indera Mahkota, Teluk Cempedak, Kemaman, Beserah, Gambang",
  },
  {
    slug: "kota-bharu",
    city: "Kota Bharu",
    state: "Kelantan",
    region: "East Coast",
    areas: "Kubang Kerian, Wakaf Che Yeh, Pengkalan Chepa, Pasir Tumboh",
  },
  {
    slug: "kuala-terengganu",
    city: "Kuala Terengganu",
    state: "Terengganu",
    region: "East Coast",
    areas: "Gong Badak, Batu Buruk, Kuala Nerus, Chabang Tiga",
  },
  {
    slug: "kuching",
    city: "Kuching",
    state: "Sarawak",
    region: "East Malaysia",
    areas: "Petra Jaya, Tabuan Jaya, Kota Samarahan, Pending, Satok",
  },
  {
    slug: "miri",
    city: "Miri",
    state: "Sarawak",
    region: "East Malaysia",
    areas: "Permyjaya, Lutong, Senadin, Marina ParkCity, Pujut",
  },
  {
    slug: "kota-kinabalu",
    city: "Kota Kinabalu",
    state: "Sabah",
    region: "East Malaysia",
    areas: "Luyang, Inanam, Likas, Penampang, Putatan, Sepanggar",
  },
];

export function getMalaysiaCityBySlug(slug: string): MalaysiaCitySeo | undefined {
  return MALAYSIA_BARBERSHOP_CITIES.find(
    (c) => c.slug === slug.toLowerCase()
  );
}
