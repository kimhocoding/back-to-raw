import { ImageResponse } from "next/og";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = (searchParams.get("title") || "Back to Raw").slice(0, 64);
  const subtitle = (
    searchParams.get("subtitle") ||
    "30초 만에, 첫 세션을 열어보세요."
  ).slice(0, 88);
  const badge = (searchParams.get("badge") || "WELLNESS COMMUNITY OS").slice(0, 32);
  const meta = (
    searchParams.get("meta") || "30초 생성 · 1초 공유 · 수수료 0원"
  ).slice(0, 64);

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
          background:
            "linear-gradient(135deg, #F3F8F5 0%, #FCFCFB 50%, #FBF5EE 100%)",
          color: "#141618",
          fontFamily: "sans-serif",
        }}
      >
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
                fontSize: "24px",
                fontWeight: 800,
                letterSpacing: "0.08em",
                color: "#141618",
              }}
            >
              BACK TO RAW
            </span>
            <div
              style={{
                width: "10px",
                height: "10px",
                borderRadius: "9999px",
                backgroundColor: "#3B7A5E",
              }}
            />
          </div>

          <div
            style={{
              backgroundColor: "rgba(255,255,255,0.85)",
              border: "1px solid rgba(20,22,24,0.1)",
              color: "#3B7A5E",
              padding: "10px 20px",
              borderRadius: "9999px",
              fontSize: "16px",
              fontWeight: 700,
              letterSpacing: "0.04em",
            }}
          >
            {badge}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: "58px",
              fontWeight: 700,
              lineHeight: 1.15,
              letterSpacing: "-0.035em",
              color: "#141618",
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: "26px",
              color: "#5E646B",
              lineHeight: 1.48,
              fontWeight: 500,
            }}
          >
            {subtitle}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(20,22,24,0.12)",
            paddingTop: "24px",
            fontSize: "20px",
            color: "#5E646B",
          }}
        >
          <span>{meta}</span>
          <span
            style={{
              color: "#141618",
              fontWeight: 700,
              letterSpacing: "-0.01em",
            }}
          >
            backtoraw.kr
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
