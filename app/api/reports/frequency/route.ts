import { NextResponse } from "next/server";
import { requireUser } from "@/lib/authServer";
import { supabaseService } from "@/lib/supabaseServer";

function daysAgo(n: number) {
  return new Date(Date.now() - n * 24 * 60 * 60 * 1000).toISOString();
}

export async function POST(req: Request) {
  try {
    const { user } = await requireUser();
    const { userId } = await req.json();
    const target = userId || user.id;

    const service = supabaseService();

    const { data: prof } = await service.from("profiles").select("role").eq("id", user.id).single();
    const isCoach = prof?.role === "coach";
    if (!isCoach && target !== user.id) return NextResponse.json({ message: "Sem permissão." }, { status: 403 });

    const from7 = daysAgo(7);
    const from30 = daysAgo(30);

    const { data: a7 } = await service.from("attendance").select("id").eq("user_id", target).gte("checked_in_at", from7);
    const { data: a30 } = await service.from("attendance").select("id").eq("user_id", target).gte("checked_in_at", from30);

    return NextResponse.json({ days7: (a7 ?? []).length, days30: (a30 ?? []).length });
  } catch {
    return NextResponse.json({ message: "Não autenticado." }, { status: 401 });
  }
}
