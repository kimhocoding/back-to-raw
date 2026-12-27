import { NextResponse } from "next/server";
import {
  createAdminSupabaseClient,
  createServerSupabaseClient,
} from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function maskName(raw?: string | null): string {
  const s = (raw ?? "").trim();
  if (!s) return "참가자";
  if (s.length <= 1) return `${s}*`;
  if (s.length === 2) return `${s[0]}*`;
  return `${s.slice(0, 2)}*`;
}

function normalizeGender(meta: Record<string, unknown>): "여성" | "남성" | "미응답" {
  const kakaoAcc = (
    meta.kakao_account && typeof meta.kakao_account === "object"
      ? meta.kakao_account
      : {}
  ) as Record<string, unknown>;
  const raw = String(meta.gender ?? kakaoAcc.gender ?? "")
    .trim()
    .toLowerCase();
  if (raw === "female" || raw === "f" || raw === "여성" || raw === "여자") {
    return "여성";
  }
  if (raw === "male" || raw === "m" || raw === "남성" || raw === "남자") {
    return "남성";
  }
  return "미응답";
}

function normalizeAgeRange(
  meta: Record<string, unknown>
): "10대" | "20대" | "30대" | "40대" | "50대+" | "미응답" {
  const kakaoAcc = (
    meta.kakao_account && typeof meta.kakao_account === "object"
      ? meta.kakao_account
      : {}
  ) as Record<string, unknown>;
  const rawRange = String(meta.age_range ?? kakaoAcc.age_range ?? "").trim();
  if (rawRange) {
    if (rawRange.startsWith("10")) return "10대";
    if (rawRange.startsWith("20")) return "20대";
    if (rawRange.startsWith("30")) return "30대";
    if (rawRange.startsWith("40")) return "40대";
    if (
      rawRange.startsWith("50") ||
      rawRange.startsWith("60") ||
      rawRange.startsWith("70") ||
      rawRange.startsWith("80") ||
      rawRange.includes("이상")
    ) {
      return "50대+";
    }
  }
  const birthYear = Number(
    meta.birth_year ??
      meta.birthyear ??
      kakaoAcc.birthyear ??
      kakaoAcc.birth_year ??
      ""
  );
  if (Number.isFinite(birthYear) && birthYear >= 1920 && birthYear <= 2020) {
    const age = new Date().getFullYear() - birthYear;
    if (age < 20) return "10대";
    if (age < 30) return "20대";
    if (age < 40) return "30대";
    if (age < 50) return "40대";
    return "50대+";
  }
  return "미응답";
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: sessionId } = await context.params;
    if (!sessionId?.trim()) {
      return NextResponse.json(
        { ok: false, message: "세션 ID가 필요합니다." },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json(
        { ok: false, message: "인증 서버를 확인할 수 없습니다." },
        { status: 503 }
      );
    }

    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();
    if (authErr || !user) {
      return NextResponse.json(
        { ok: false, message: "로그인이 필요합니다." },
        { status: 401 }
      );
    }

    const { data: staffCheck, error: staffErr } = await supabase.rpc(
      "is_session_staff",
      {
        p_session_id: sessionId,
        p_uid: user.id,
      }
    );
    if (staffErr) {
      console.error("[api/manage/report] is_session_staff error:", staffErr.message);
    }
    if (!staffCheck) {
      return NextResponse.json(
        { ok: false, message: "세션 호스트 또는 운영진만 결과 리포트를 볼 수 있습니다." },
        { status: 403 }
      );
    }

    const admin = createAdminSupabaseClient();
    const db = admin ?? supabase;

    const { data: sess, error: sessErr } = await db
      .from("sessions")
      .select("id, host_id, title, starts_at, location_name, region")
      .eq("id", sessionId)
      .maybeSingle();

    if (sessErr || !sess) {
      return NextResponse.json(
        { ok: false, message: "세션을 찾을 수 없습니다." },
        { status: 404 }
      );
    }

    const [regsRes, hostSessionsRes, reviewsRes] = await Promise.all([
      db
        .from("registrations")
        .select("id, user_id, status")
        .eq("session_id", sessionId)
        .in("status", ["confirmed", "attended"]),
      db.from("sessions").select("id").eq("host_id", sess.host_id),
      db
        .from("reviews")
        .select("id, author_name, rating, content, created_at")
        .eq("session_id", sessionId)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

    const confirmedRows = regsRes.data ?? [];
    const totalConfirmed = confirmedRows.length;
    const attendedCount = confirmedRows.filter((r) => r.status === "attended").length;
    const attendanceRate =
      totalConfirmed > 0
        ? Math.round((attendedCount / totalConfirmed) * 1000) / 10
        : 0;

    // Compute first-time guest rate across this host's other sessions
    const uniqueUserIds = Array.from(
      new Set(
        confirmedRows
          .map((r) => r.user_id)
          .filter((uid): uid is string => typeof uid === "string" && uid.length > 0)
      )
    );
    const otherSessionIds = (hostSessionsRes.data ?? [])
      .map((s) => s.id)
      .filter((sid) => sid !== sessionId);

    const returningUserSet = new Set<string>();
    if (uniqueUserIds.length > 0 && otherSessionIds.length > 0) {
      const { data: priorRegs } = await db
        .from("registrations")
        .select("user_id")
        .in("session_id", otherSessionIds)
        .in("user_id", uniqueUserIds)
        .in("status", ["confirmed", "attended"]);
      for (const pr of priorRegs ?? []) {
        if (pr.user_id) returningUserSet.add(pr.user_id);
      }
    }

    const firstTimeCount = confirmedRows.filter(
      (r) => !r.user_id || !returningUserSet.has(r.user_id)
    ).length;
    const firstTimeRate =
      totalConfirmed > 0
        ? Math.round((firstTimeCount / totalConfirmed) * 1000) / 10
        : 0;

    // Reviews summary
    const reviewRows = reviewsRes.data ?? [];
    const reviewCount = reviewRows.length;
    const avgRating =
      reviewCount > 0
        ? Math.round(
            (reviewRows.reduce((sum, r) => sum + Number(r.rating || 0), 0) /
              reviewCount) *
              10
          ) / 10
        : 0;

    const recentReviews = reviewRows.map((r) => ({
      id: r.id,
      maskedAuthor: maskName(r.author_name),
      rating: Number(r.rating || 5),
      content: String(r.content || ""),
      createdAt: r.created_at,
    }));

    // Anonymous demographics aggregation via auth.admin.getUserById (never exposes PII)
    const genderCounts: Record<"여성" | "남성" | "미응답", number> = {
      여성: 0,
      남성: 0,
      미응답: 0,
    };
    const ageCounts: Record<"10대" | "20대" | "30대" | "40대" | "50대+" | "미응답", number> = {
      "10대": 0,
      "20대": 0,
      "30대": 0,
      "40대": 0,
      "50대+": 0,
      미응답: 0,
    };

    const userMetaMap = new Map<string, Record<string, unknown>>();
    if (admin && uniqueUserIds.length > 0) {
      const CHUNK = 10;
      for (let i = 0; i < uniqueUserIds.length; i += CHUNK) {
        const slice = uniqueUserIds.slice(i, i + CHUNK);
        const results = await Promise.all(
          slice.map((uid) =>
            admin.auth.admin
              .getUserById(uid)
              .then((res) => ({
                uid,
                meta: (res.data?.user?.user_metadata ?? {}) as Record<string, unknown>,
              }))
              .catch(() => ({ uid, meta: {} as Record<string, unknown> }))
          )
        );
        for (const item of results) {
          userMetaMap.set(item.uid, item.meta);
        }
      }
    }

    for (const row of confirmedRows) {
      const meta = row.user_id ? userMetaMap.get(row.user_id) ?? {} : {};
      genderCounts[normalizeGender(meta)] += 1;
      ageCounts[normalizeAgeRange(meta)] += 1;
    }

    const genderResponded = genderCounts.여성 + genderCounts.남성;
    const ageResponded =
      ageCounts["10대"] +
      ageCounts["20대"] +
      ageCounts["30대"] +
      ageCounts["40대"] +
      ageCounts["50대+"];

    const genderDistribution = (["여성", "남성"] as const).map((label) => ({
      label,
      count: genderCounts[label],
      pct:
        genderResponded > 0
          ? Math.round((genderCounts[label] / genderResponded) * 100)
          : 0,
    }));

    const ageDistribution = (["10대", "20대", "30대", "40대", "50대+"] as const).map(
      (label) => ({
        label,
        count: ageCounts[label],
        pct:
          ageResponded > 0
            ? Math.round((ageCounts[label] / ageResponded) * 100)
            : 0,
      })
    );

    return NextResponse.json({
      ok: true,
      session: {
        id: sess.id,
        title: sess.title,
        startsAt: sess.starts_at,
        locationName: sess.location_name,
        region: sess.region || "",
      },
      totalConfirmed,
      attendedCount,
      attendanceRate,
      firstTimeCount,
      firstTimeRate,
      avgRating,
      reviewCount,
      recentReviews,
      demographics: {
        genderResponded,
        genderUnanswered: genderCounts.미응답,
        gender: genderDistribution,
        ageResponded,
        ageUnanswered: ageCounts.미응답,
        age: ageDistribution,
      },
    });
  } catch (err) {
    console.error("[api/manage/report] unexpected error:", err);
    return NextResponse.json(
      { ok: false, message: "결과 리포트 집계 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
