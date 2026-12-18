import { ImageResponse } from "next/og";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = (searchParams.get("title") || "Back to Raw").slice(0, 60);
  const subtitle = (
    searchParams.get("subtitle") ||
    "서울에서 지금, 함께 움직이는 시간 · 스포츠 커뮤니티 OS"
  ).slice(0, 84);
  const badge = (searchParams.get("badge") || "SEOUL SESSION").slice(0, 28);
  const meta = (
    searchParams.get("meta") || "back-to-raw.vercel.app · 호스트 평생 월 0원"
  ).slice(0, 56);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          backgroundColor: "#FFFFFF",
          color: "#0E0F10",
          fontFamily: "sans-serif",
          borderTop: "10px solid #0E0F10",
        }}
      >
        {/* Top Masthead Row */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span
              style={{
                fontSize: "26px",
                fontWeight: 800,
                letterSpacing: "0.08em",
                color: "#0E0F10",
              }}
            >
              BACK TO RAW
            </span>
            <div
              style={{
                width: "10px",
                height: "10px",
                backgroundColor: "#E8451E",
              }}
            />
          </div>

          <div
            style={{
              backgroundColor: "#F5F4F0",
              border: "1px solid #DCDAD3",
              color: "#0E0F10",
              padding: "10px 18px",
              borderRadius: "6px",
              fontSize: "17px",
              fontWeight: 700,
              letterSpacing: "0.04em",
            }}
          >
            {badge}
          </div>
        </div>

        {/* Editorial Headline & Subcopy */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: "60px",
              fontWeight: 800,
              lineHeight: 1.12,
              letterSpacing: "-0.035em",
              color: "#0E0F10",
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: "26px",
              color: "#5A5D62",
              lineHeight: 1.45,
              fontWeight: 500,
            }}
          >
            {subtitle}
          </div>
        </div>

        {/* Bottom 1px Strong Rule */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "2px solid #0E0F10",
            paddingTop: "22px",
            fontSize: "20px",
            color: "#5A5D62",
          }}
        >
          <span>{meta}</span>
          <span
            style={{
              color: "#0E0F10",
              fontWeight: 800,
              letterSpacing: "-0.01em",
            }}
          >
            back-to-raw.vercel.app
          </span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
