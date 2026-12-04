import { ImageResponse } from "next/og";
import { getPublicPortfolio } from "@/lib/public-portfolio";

export const alt = "Portfolio Open Graph Image";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const { data } = await getPublicPortfolio();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "72px",
          background: "linear-gradient(135deg, #09090b 0%, #1e1b4b 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            fontSize: 22,
            color: "#818cf8",
            marginBottom: 16,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
          }}
        >
          Portfolio
        </div>
        <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.1 }}>
          {data.profile.name}
        </div>
        {data.profile.headline && (
          <div
            style={{
              fontSize: 30,
              color: "#cbd5e1",
              marginTop: 20,
              maxWidth: 900,
              lineHeight: 1.35,
            }}
          >
            {data.profile.headline}
          </div>
        )}
      </div>
    ),
    { ...size }
  );
}
