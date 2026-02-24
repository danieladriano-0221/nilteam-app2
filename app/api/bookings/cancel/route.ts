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
    const twoHours = 2 * 60 * 60 * 1000;

    if (start - now < twoHours) return NextResponse.json({ message: "Cancelamento permitido apenas até 2h antes." }, { status: 403 });

    const { data: my } = await service
      .from("bookings")
      .select("id,status")
      .eq("session_id", sessionId)
      .eq("user_id", user.id)
      .in("status", ["booked", "waitlist"])
      .single();

    if (!my) return NextResponse.json({ message: "Você não tem reserva nessa sessão." }, { status: 404 });

    await service.from("bookings").update({ status: "cancelled" }).eq("id", my.id);

    if (my.status === "booked") {
      const { data: next } = await service
        .from("bookings")
        .select("id")
        .eq("session_id", sessionId)
        .eq("status", "waitlist")
        .order("created_at", { ascending: true })
        .limit(1);

      if (next && next[0]) {
        await service.from("bookings").update({ status: "booked" }).eq("id", next[0].id);
      }
    }

    return NextResponse.json({ message: "Cancelado." });
  } catch {
    return NextResponse.json({ message: "Não autenticado." }, { status: 401 });
  }
}
