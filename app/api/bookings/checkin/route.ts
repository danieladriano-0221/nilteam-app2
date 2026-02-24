import { NextResponse } from "next/server";
import { requireUser } from "@/lib/authServer";
import { supabaseService } from "@/lib/supabaseServer";

export async function POST(req: Request) {
  try {
    const { user } = await requireUser();
    const { sessionId } = await req.json();
    const service = supabaseService();

    const { data: sess } = await service.from("class_sessions").select("id,starts_at").eq("id", sessionId).single();
    if (!sess) return NextResponse.json({ message: "Sessão não encontrada." }, { status: 404 });

    const start = new Date(sess.starts_at).getTime();
    const now = Date.now();

    const windowBefore = 30 * 60 * 1000;
    const windowAfter = 5 * 60 * 1000;

    if (now < start - windowBefore) return NextResponse.json({ message: "Check-in abre 30 min antes." }, { status: 403 });
    if (now > start + windowAfter) return NextResponse.json({ message: "Check-in passou do limite (+5 min)." }, { status: 403 });

    const { data: booking } = await service
      .from("bookings")
      .select("id,status")
      .eq("session_id", sessionId)
      .eq("user_id", user.id)
      .eq("status", "booked")
      .maybeSingle();

    if (!booking) return NextResponse.json({ message: "Você precisa estar com reserva confirmada para check-in." }, { status: 403 });

    const { data: existing } = await service.from("attendance").select("id").eq("session_id", sessionId).eq("user_id", user.id).limit(1);
    if (existing && existing[0]) return NextResponse.json({ message: "Presença já registrada." });

    const { error } = await service.from("attendance").insert({ session_id: sessionId, user_id: user.id, method: "qr" });
    if (error) return NextResponse.json({ message: error.message }, { status: 400 });

    return NextResponse.json({ message: "Check-in confirmado." });
  } catch {
    return NextResponse.json({ message: "Não autenticado." }, { status: 401 });
  }
}
