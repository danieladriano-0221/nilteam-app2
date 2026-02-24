import { NextResponse } from "next/server";
import { requireUser } from "@/lib/authServer";
import { supabaseService } from "@/lib/supabaseServer";

export async function POST(req: Request) {
  try {
    const { user } = await requireUser();
    const { planId, referenceMonth, amount } = await req.json();
    const service = supabaseService();

    const { error } = await service.from("payments").insert({
      user_id: user.id,
      plan_id: planId,
      reference_month: referenceMonth,
      amount,
      status: "pending",
    });

    if (error) return NextResponse.json({ message: error.message }, { status: 400 });

    return NextResponse.json({ message: "Pagamento registrado como pendente. Envie o comprovante no WhatsApp." });
  } catch {
    return NextResponse.json({ message: "Não autenticado." }, { status: 401 });
  }
}
