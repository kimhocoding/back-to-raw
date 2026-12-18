export const BUSINESS_INFO = {
  name: process.env.NEXT_PUBLIC_BIZ_NAME?.trim() || "Back to Raw (백투로우)",
  owner: process.env.NEXT_PUBLIC_BIZ_OWNER?.trim() || "대표자명 (사업자 등록 반영 예정)",
  regNo: process.env.NEXT_PUBLIC_BIZ_REG_NO?.trim() || "사업자등록번호 등록 예정",
  ecommerceNo:
    process.env.NEXT_PUBLIC_ECOMMERCE_NO?.trim() || "통신판매업신고번호 등록 예정",
  address:
    process.env.NEXT_PUBLIC_BIZ_ADDRESS?.trim() || "서울특별시 (사업장 주소 반영 예정)",
  supportEmail:
    process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || "support@backtoraw.kr",
};
