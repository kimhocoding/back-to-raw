import { ImageResponse } from "next/og";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = (searchParams.get("title") || "Back to Raw").slice(0, 60);
  const subtitle = (
    searchParams.get("subtitle") || "Move Time Outside · Active Sports OS"
  ).slice(0, 80);
  const badge = (searchParams.get("badge") || "SEOUL SESSION").slice(0, 24);
  const meta = (searchParams.get("meta") || "back-to-raw.vercel.app · 호스트 월 0원").slice(0, 50);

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
          backgroundColor: "#FAFAFA",
          backgroundImage:
            "radial-gradient(circle at 18% 0%, rgba(255,206,178,0.45) 0%, transparent 50%), radial-gradient(circle at 85% 10%, rgba(180,232,224,0.48) 0%, transparent 52%), radial-gradient(circle at 52% 0%, rgba(214,198,255,0.34) 0%, transparent 48%)",
          color: "#131517",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ fontSize: "26px", fontWeight: 600, letterSpacing: "-0.03em" }}>
              Back to Raw ✦
            </span>
          </div>

          <div
            style={{
              backgroundColor: "rgba(19,21,23,0.07)",
              color: "#131517",
              padding: "10px 20px",
              borderRadius: "9999px",
              fontSize: "17px",
              fontWeight: 600,
            }}
          >
            {badge}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "56px",
              fontWeight: 600,
              lineHeight: 1.14,
              letterSpacing: "-0.03em",
              color: "#131517",
            }}
          >
            {title}
          </div>
          <div style={{ fontSize: "26px", color: "#696D73", lineHeight: 1.45 }}>
            {subtitle}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(19,21,23,0.09)",
            paddingTop: "24px",
            fontSize: "20px",
            color: "#696D73",
          }}
        >
          <span>{meta}</span>
          <span style={{ color: "#131517", fontWeight: 600 }}>back-to-raw.vercel.app</span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
