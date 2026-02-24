import { NextResponse } from "next/server";
import { requireUser } from "@/lib/authServer";
import { supabaseService } from "@/lib/supabaseServer";

export async function POST(req: Request) {
  try {
    const { user } = await requireUser();
    const { sessionId } = await req.json();
    const service = supabaseService();

    // Bloqueio por membership ativa (data)
    const { data: memb } = await service
      .from("memberships")
      .select("end_date,status")
      .eq("user_id", user.id)
      .eq("status", "active")
      .order("end_date", { ascending: false })
      .limit(1);

    const ok = memb && memb[0] && new Date() <= new Date(memb[0].end_date + "T23:59:59-03:00");
    if (!ok) return NextResponse.json({ message: "Seu acesso está pendente. Regularize a mensalidade." }, { status: 403 });

    const { data: sess, error: sErr } = await service
      .from("class_sessions")
      .select("id,starts_at,capacity")
      .eq("id", sessionId)
      .single();

    if (sErr || !sess) return NextResponse.json({ message: "Sessão não encontrada." }, { status: 404 });

    const { data: existing } = await service
      .from("bookings")
      .select("id,status")
      .eq("session_id", sessionId)
      .eq("user_id", user.id)
      .in("status", ["booked", "waitlist"])
      .limit(1);

    if (existing && existing[0]) return NextResponse.json({ message: "Você já tem reserva/fila nessa aula." });

    const { data: booked } = await service
      .from("bookings")
      .select("id")
      .eq("session_id", sessionId)
      .eq("status", "booked");

    const status = (booked ?? []).length >= sess.capacity ? "waitlist" : "booked";
    const { error } = await service.from("bookings").insert({ session_id: sessionId, user_id: user.id, status });

    if (error) return NextResponse.json({ message: error.message }, { status: 400 });

    return NextResponse.json({ message: status === "booked" ? "Reserva confirmada." : "Aula lotada. Você entrou na fila." });
  } catch {
    return NextResponse.json({ message: "Não autenticado." }, { status: 401 });
  }
}
