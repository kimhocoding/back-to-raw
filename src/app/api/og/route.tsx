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
            "linear-gradient(135deg, #EEF4F0 0%, #FAFBF9 55%, #F2F6F3 100%)",
          color: "#121F18",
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
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "12px",
                height: "12px",
                borderRadius: "9999px",
                backgroundColor: "#1B4332",
              }}
            />
            <span
              style={{
                fontSize: "24px",
                fontWeight: 800,
                letterSpacing: "0.08em",
                color: "#121F18",
              }}
            >
              BACK TO RAW
            </span>
          </div>

          <div
            style={{
              backgroundColor: "#EEF4F0",
              border: "1px solid rgba(27,67,50,0.16)",
              color: "#1B4332",
              padding: "10px 22px",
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
              color: "#121F18",
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: "26px",
              color: "#53635A",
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
            borderTop: "1px solid rgba(18,31,24,0.12)",
            paddingTop: "24px",
            fontSize: "20px",
            color: "#53635A",
          }}
        >
          <span>{meta}</span>
          <span
            style={{
              color: "#1B4332",
              fontWeight: 800,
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
