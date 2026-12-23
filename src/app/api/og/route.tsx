import { ImageResponse } from "next/og";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = (searchParams.get("title") || "Back to Raw").slice(0, 64);
  const subtitle = (
    searchParams.get("subtitle") ||
    "본래의 에너지는 함께 움직이고, 숨 쉬고, 회복할 때 깨어난다."
  ).slice(0, 88);
  const badge = (searchParams.get("badge") || "WELLNESS COMMUNITY OS").slice(0, 32);
  const meta = (
    searchParams.get("meta") || "전국 웰니스 호스트 30초 세션 개설 · 수수료 0%"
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
          backgroundColor: "#FFFFFF",
          color: "#0E0F10",
          fontFamily: "sans-serif",
          borderTop: "10px solid #0E0F10",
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
              fontWeight: 800,
              lineHeight: 1.14,
              letterSpacing: "-0.035em",
              color: "#0E0F10",
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: "25px",
              color: "#5A5D62",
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
