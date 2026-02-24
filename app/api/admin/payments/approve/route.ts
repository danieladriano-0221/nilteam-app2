import { NextResponse } from "next/server";
import { requireCoach } from "@/lib/authServer";
import { addMonths } from "date-fns";

function toISODate(d: Date) {
  return d.toISOString().slice(0, 10);
}

export async function POST(req: Request) {
  try {
    const { user: coach, service } = await requireCoach();
    const { paymentId, approve, note } = await req.json();

    const { data: payment, error: pErr } = await service
      .from("payments")
      .select("id, user_id, plan_id, membership_id, reference_month, amount, status")
      .eq("id", paymentId)
      .single();

    if (pErr || !payment) return NextResponse.json({ message: "Pagamento não encontrado." }, { status: 404 });
    if (!payment.plan_id) return NextResponse.json({ message: "Pagamento sem plan_id. Refaça o registro." }, { status: 400 });

    if (!approve) {
      const { error } = await service
        .from("payments")
        .update({ status: "rejected", approved_by: coach.id, approved_at: new Date().toISOString(), note: note ?? null })
        .eq("id", paymentId);

      if (error) return NextResponse.json({ message: error.message }, { status: 400 });
      return NextResponse.json({ message: "Pagamento rejeitado." });
    }

    await service
      .from("payments")
      .update({ status: "approved", approved_by: coach.id, approved_at: new Date().toISOString(), note: note ?? null })
      .eq("id", paymentId);

    const { data: plan, error: planErr } = await service
      .from("plans")
      .select("id, duration_months")
      .eq("id", payment.plan_id)
      .single();

    if (planErr || !plan) return NextResponse.json({ message: "Plano não encontrado." }, { status: 400 });

    const months = Number(plan.duration_months || 1);

    const { data: current } = await service
      .from("memberships")
      .select("*")
      .eq("user_id", payment.user_id)
      .eq("status", "active")
      .order("end_date", { ascending: false })
      .limit(1);

    const today = new Date();

    if (current && current[0]) {
      const end = new Date(current[0].end_date + "T23:59:59-03:00");
      const base = end >= today ? end : today;
      const newEnd = addMonths(base, months);
      const updatedEnd = toISODate(newEnd);

      const { error: mErr } = await service
        .from("memberships")
        .update({ end_date: updatedEnd, plan_id: payment.plan_id, status: "active" })
        .eq("id", current[0].id);

      if (mErr) return NextResponse.json({ message: mErr.message }, { status: 400 });

      await service.from("payments").update({ membership_id: current[0].id }).eq("id", paymentId);
      return NextResponse.json({ message: "Pagamento aprovado e matrícula estendida." });
    }

    const start = toISODate(today);
    const end = toISODate(addMonths(today, months));

    const { data: newM, error: newErr } = await service
      .from("memberships")
      .insert({ user_id: payment.user_id, plan_id: payment.plan_id, start_date: start, end_date: end, status: "active" })
      .select("*")
      .single();

    if (newErr) return NextResponse.json({ message: newErr.message }, { status: 400 });

    await service.from("payments").update({ membership_id: newM.id }).eq("id", paymentId);

    return NextResponse.json({ message: "Pagamento aprovado e matrícula ativada." });
  } catch (e: any) {
    const msg = e?.message === "NOT_COACH" ? "Acesso apenas para coach." : "Erro ao aprovar pagamento.";
    return NextResponse.json({ message: msg }, { status: 403 });
  }
}
