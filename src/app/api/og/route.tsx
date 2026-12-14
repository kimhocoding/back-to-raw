import { ImageResponse } from "next/og";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = (searchParams.get("title") || "BACK TO RAW").slice(0, 60);
  const subtitle = (
    searchParams.get("subtitle") || "Move Time Outside · Active Sports OS"
  ).slice(0, 80);
  const badge = (searchParams.get("badge") || "LIVE SESSION").slice(0, 24);
  const meta = (searchParams.get("meta") || "SEOUL · ₩0 HOST OS").slice(0, 50);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px",
          backgroundColor: "#F6F6F2",
          color: "#0A0A0A",
          fontFamily: "sans-serif",
          border: "16px solid #0A0A0A",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: "3px solid #0A0A0A",
            paddingBottom: "24px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <span style={{ fontSize: "30px", fontWeight: 900, letterSpacing: "-0.05em" }}>
              BACK TO RAW
            </span>
          </div>

          <div
            style={{
              backgroundColor: "#FF4500",
              color: "#FFFFFF",
              padding: "10px 22px",
              fontSize: "18px",
              fontWeight: 800,
              letterSpacing: "0.06em",
            }}
          >
            {badge}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "58px",
              fontWeight: 900,
              lineHeight: 1.1,
              letterSpacing: "-0.04em",
              color: "#0A0A0A",
            }}
          >
            {title}
          </div>
          <div style={{ fontSize: "26px", color: "#52544F", lineHeight: 1.4 }}>
            {subtitle}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "3px solid #0A0A0A",
            paddingTop: "24px",
            fontSize: "20px",
            fontWeight: 700,
            color: "#0A0A0A",
          }}
        >
          <span>{meta}</span>
          <span style={{ color: "#FF4500", fontWeight: 900 }}>backtoraw.kr</span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
