import { ImageResponse } from "next/og";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const variant = searchParams.get("variant") === "full" ? "full" : "icon";
  const download = searchParams.get("download") === "1";

  const image =
    variant === "full"
      ? new ImageResponse(
          (
            <div
              style={{
                width: "100%",
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "#113C2D",
              }}
            >
              <div
                style={{
                  width: 880,
                  height: 880,
                  borderRadius: 440,
                  border: "4px solid rgba(247, 246, 242, 0.22)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <svg
                  width="280"
                  height="280"
                  viewBox="0 0 64 64"
                  fill="none"
                  style={{ display: "flex", marginBottom: 10 }}
                >
                  <circle
                    cx="22"
                    cy="22"
                    r="5.5"
                    stroke="#FFFFFF"
                    strokeWidth="3.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle
                    cx="22"
                    cy="42"
                    r="5.5"
                    stroke="#FFFFFF"
                    strokeWidth="3.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <line
                    x1="26.5"
                    y1="25.5"
                    x2="46"
                    y2="41"
                    stroke="#FFFFFF"
                    strokeWidth="3.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <line
                    x1="26.5"
                    y1="38.5"
                    x2="46"
                    y2="23"
                    stroke="#FFFFFF"
                    strokeWidth="3.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <div
                  style={{
                    color: "#FFFFFF",
                    fontSize: 128,
                    fontWeight: 700,
                    letterSpacing: "-0.03em",
                    lineHeight: 1.05,
                    fontFamily: "system-ui, sans-serif",
                  }}
                >
                  Barbers
                </div>
                <div
                  style={{
                    color: "rgba(247, 246, 242, 0.85)",
                    fontSize: 36,
                    fontWeight: 500,
                    letterSpacing: "0.04em",
                    marginTop: 14,
                    fontFamily: "system-ui, sans-serif",
                  }}
                >
                  www.barbers.com.my
                </div>
              </div>
            </div>
          ),
          { width: 1080, height: 1080 }
        )
      : new ImageResponse(
          (
            <div
              style={{
                width: "100%",
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "#113C2D",
              }}
            >
              <svg
                width="640"
                height="640"
                viewBox="0 0 64 64"
                fill="none"
                style={{ display: "flex" }}
              >
                <circle
                  cx="22"
                  cy="22"
                  r="5.5"
                  stroke="#FFFFFF"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle
                  cx="22"
                  cy="42"
                  r="5.5"
                  stroke="#FFFFFF"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <line
                  x1="26.5"
                  y1="25.5"
                  x2="46"
                  y2="41"
                  stroke="#FFFFFF"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <line
                  x1="26.5"
                  y1="38.5"
                  x2="46"
                  y2="23"
                  stroke="#FFFFFF"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          ),
          { width: 1080, height: 1080 }
        );

  const headers = new Headers(image.headers);
  headers.set("Content-Type", "image/png");
  headers.set("Cache-Control", "public, max-age=86400");
  if (download) {
    headers.set(
      "Content-Disposition",
      `attachment; filename="barbers-logo-${variant}.png"`
    );
  }

  return new Response(image.body, {
    status: 200,
    headers,
  });
}
