import { NextResponse } from "next/server";
import { requireCoach } from "@/lib/authServer";

export async function POST(req: Request) {
  try {
    const { service } = await requireCoach();
    const { sessionId, userId } = await req.json();

    const { data: existing } = await service
      .from("attendance")
      .select("id")
      .eq("session_id", sessionId)
      .eq("user_id", userId)
      .limit(1);

    if (existing && existing[0]) return NextResponse.json({ message: "Aluno já está marcado como presente." });

    const { error } = await service.from("attendance").insert({ session_id: sessionId, user_id: userId, method: "manual" });
    if (error) return NextResponse.json({ message: error.message }, { status: 400 });

    return NextResponse.json({ message: "Presença marcada (manual)." });
  } catch (e: any) {
    const msg = e?.message === "NOT_COACH" ? "Acesso apenas para coach." : "Erro ao marcar presença.";
    return NextResponse.json({ message: msg }, { status: 403 });
  }
}
