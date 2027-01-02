import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { ok: false, message: "종료된 기능입니다." },
    { status: 410 }
  );
}

export async function GET() {
  return NextResponse.json(
    { ok: false, message: "종료된 기능입니다." },
    { status: 410 }
  );
}
