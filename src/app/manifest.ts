import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Barbers | Walk-In QR Queue & Booking",
    short_name: "Barbers",
    description:
      "www.barbers.com.my — Walk-in QR queue, pre-booking, and live barber chair management.",
    start_url: "/",
    display: "standalone",
    background_color: "#F7F6F2",
    theme_color: "#113C2D",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
