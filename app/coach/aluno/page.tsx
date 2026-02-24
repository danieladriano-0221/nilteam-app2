"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { page, card, btnSecondary, btnGhost } from "@/app/_ui/styles";

export default function CoachAluno() {
  const params = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
  const alunoId = params.get("id") ?? "";

  const [aluno, setAluno] = useState<any>(null);
  const [memb, setMemb] = useState<any>(null);
  const [freq7, setFreq7] = useState(0);
  const [freq30, setFreq30] = useState(0);

  useEffect(() => {
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return (window.location.href = "/login");

      const { data: prof } = await supabase.from("profiles").select("role").eq("id", auth.user.id).single();
      if (!prof || prof.role !== "coach") return (window.location.href = "/home");

      const { data: p } = await supabase.from("profiles").select("id,name,whatsapp").eq("id", alunoId).single();
      setAluno(p);

      const { data: ms } = await supabase
        .from("memberships")
        .select("end_date, plans(name)")
        .eq("user_id", alunoId)
        .eq("status", "active")
        .order("end_date", { ascending: false })
        .limit(1);

      setMemb(ms && ms[0] ? ms[0] : null);

      const res = await fetch("/api/reports/frequency", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: alunoId }),
      });
      const json = await res.json();
      setFreq7(json.days7 ?? 0);
      setFreq30(json.days30 ?? 0);
    })();
  }, [alunoId]);

  const wa = aluno?.whatsapp ? `https://wa.me/55${String(aluno.whatsapp).replace(/\D/g, "")}` : null;

  return (
    <div style={page}>
      <h1 style={{ marginTop: 0 }}>Aluno</h1>

      <div style={card}>
        <div style={{ fontWeight: 900, fontSize: 18 }}>{aluno?.name ?? "—"}</div>
        <div style={{ opacity: 0.8, marginTop: 6 }}>
          Plano: {(memb as any)?.plans?.name ?? "—"} • Vencimento: {memb?.end_date ?? "—"}
        </div>

        <div style={{ marginTop: 10, display: "flex", gap: 10, flexWrap: "wrap" }}>
          {wa ? <a style={btnSecondary as any} href={wa} target="_blank" rel="noreferrer">WhatsApp</a> : <span style={{ opacity: 0.7 }}>Sem WhatsApp</span>}
        </div>
      </div>

      <div style={card}>
        <div style={{ fontWeight: 900 }}>Frequência (presenças)</div>
        <div style={{ marginTop: 10, display: "flex", gap: 10, flexWrap: "wrap" }}>
          <div style={{ border: "1px solid #222", background: "#0f0f0f", borderRadius: 16, padding: 14, minWidth: 160 }}>
            <div style={{ fontSize: 12, opacity: 0.7 }}>Últimos 7 dias</div>
            <div style={{ fontSize: 20, fontWeight: 900 }}>{freq7}</div>
          </div>
          <div style={{ border: "1px solid #222", background: "#0f0f0f", borderRadius: 16, padding: 14, minWidth: 160 }}>
            <div style={{ fontSize: 12, opacity: 0.7 }}>Últimos 30 dias</div>
            <div style={{ fontSize: 20, fontWeight: 900 }}>{freq30}</div>
          </div>
        </div>
      </div>

      <button style={{ ...btnGhost, marginTop: 14 }} onClick={() => (window.location.href = "/coach")}>Voltar</button>
    </div>
  );
}
