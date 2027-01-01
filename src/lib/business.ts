export const BUSINESS_INFO = {
  name: process.env.NEXT_PUBLIC_BIZ_NAME?.trim() || "사주로",
  serviceName:
    process.env.NEXT_PUBLIC_SERVICE_NAME?.trim() || "Back to Raw (백투로우)",
  owner: process.env.NEXT_PUBLIC_BIZ_OWNER?.trim() || "김호진",
  regNo: process.env.NEXT_PUBLIC_BIZ_REG_NO?.trim() || "185-12-03000",
  ecommerceNo:
    process.env.NEXT_PUBLIC_ECOMMERCE_NO?.trim() ||
    "제 2026-서울강동-1988 호",
  address:
    process.env.NEXT_PUBLIC_BIZ_ADDRESS?.trim() ||
    "서울특별시 강동구 천호대로176길 10-12, 503호(성내동)",
  supportEmail:
    process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || "support@backtoraw.kr",
  supportPhone: process.env.NEXT_PUBLIC_SUPPORT_PHONE?.trim() || "",
  domain: process.env.NEXT_PUBLIC_SITE_DOMAIN?.trim() || "backtoraw.kr",
};
