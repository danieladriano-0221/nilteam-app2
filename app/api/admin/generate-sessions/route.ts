import { NextResponse } from "next/server";
import { requireCoach } from "@/lib/authServer";
import { addDays, format } from "date-fns";

function weekday1to7(d: Date) {
  const js = d.getDay();
  return js === 0 ? 7 : js;
}

export async function POST() {
  try {
    const { service } = await requireCoach();

    const { data: templates, error: tErr } = await service.from("class_templates").select("*");
    if (tErr) return NextResponse.json({ message: tErr.message }, { status: 400 });
    if (!templates?.length) return NextResponse.json({ message: "Sem templates cadastrados." }, { status: 400 });

    const days = 14;
    const now = new Date();
    const inserts: any[] = [];

    for (let i = 0; i < days; i++) {
      const d = addDays(now, i);
      const wd = weekday1to7(d);
      const todays = templates.filter((t: any) => t.weekday === wd);

      for (const t of todays) {
        const isoDate = format(d, "yyyy-MM-dd");
        const startsAt = new Date(`${isoDate}T${t.time_hhmm}:00-03:00`).toISOString();
        inserts.push({ template_id: t.id, starts_at: startsAt, capacity: t.capacity ?? 20 });
      }
    }

    const fromISO = new Date(now.getTime() - 60 * 60 * 1000).toISOString();
    const toISO = addDays(now, days).toISOString();

    const { data: existing } = await service
      .from("class_sessions")
      .select("template_id, starts_at")
      .gte("starts_at", fromISO)
      .lte("starts_at", toISO);

    const existsSet = new Set((existing ?? []).map((x: any) => `${x.template_id}|${x.starts_at}`));
    const finalInserts = inserts.filter((x) => !existsSet.has(`${x.template_id}|${x.starts_at}`));

    if (!finalInserts.length) return NextResponse.json({ message: "Sessões já estavam geradas para esse período." });

    const { error: insErr } = await service.from("class_sessions").insert(finalInserts);
    if (insErr) return NextResponse.json({ message: insErr.message }, { status: 400 });

    return NextResponse.json({ message: `Sessões geradas: ${finalInserts.length}` });
  } catch (e: any) {
    const msg = e?.message === "NOT_COACH" ? "Acesso apenas para coach." : "Erro ao gerar sessões.";
    return NextResponse.json({ message: msg }, { status: 403 });
  }
}
