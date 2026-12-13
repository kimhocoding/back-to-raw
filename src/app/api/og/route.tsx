import { ImageResponse } from "next/og";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = (searchParams.get("title") || "BACK TO RAW").slice(0, 60);
  const subtitle = (
    searchParams.get("subtitle") || "Move Time Outside · Active Sports OS"
  ).slice(0, 80);
  const badge = (searchParams.get("badge") || "LIVE SESSION").slice(0, 24);
  const meta = (searchParams.get("meta") || "SEOUL · 0-WON HOST OS").slice(0, 50);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          backgroundColor: "#0C0D0C",
          backgroundImage:
            "radial-gradient(circle at 88% 14%, rgba(204,255,0,0.28) 0%, transparent 45%), radial-gradient(circle at 10% 90%, rgba(255,77,42,0.18) 0%, transparent 40%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "12px",
                backgroundColor: "#CCFF00",
                color: "#0C0D0C",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "24px",
                fontWeight: 800,
              }}
            >
              ✦
            </div>
            <span style={{ fontSize: "26px", fontWeight: 800, letterSpacing: "-0.04em" }}>
              BACK TO RAW
            </span>
          </div>

          <div
            style={{
              backgroundColor: "#CCFF00",
              color: "#0C0D0C",
              padding: "10px 22px",
              borderRadius: "9999px",
              fontSize: "18px",
              fontWeight: 800,
              letterSpacing: "0.06em",
            }}
          >
            {badge}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: "58px",
              fontWeight: 800,
              lineHeight: 1.15,
              letterSpacing: "-0.03em",
              color: "#FFFFFF",
            }}
          >
            {title}
          </div>
          <div style={{ fontSize: "26px", color: "rgba(255,255,255,0.72)", lineHeight: 1.4 }}>
            {subtitle}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(255,255,255,0.15)",
            paddingTop: "28px",
            fontSize: "20px",
            color: "rgba(255,255,255,0.78)",
          }}
        >
          <span>{meta}</span>
          <span style={{ color: "#CCFF00", fontWeight: 700 }}>backtoraw.kr</span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
