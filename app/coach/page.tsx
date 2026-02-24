"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { page, card, row, btnPrimary, btnSecondary, btnGhost } from "@/app/_ui/styles";

export default function CoachPage() {
  const [tab, setTab] = useState<"pagamentos" | "alunos" | "aulas">("pagamentos");
  const [students, setStudents] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [memberships, setMemberships] = useState<any[]>([]);

  const studentsById = useMemo(() => {
    const m = new Map<string, any>();
    students.forEach((s) => m.set(s.id, s));
    return m;
  }, [students]);

  const activeByUser = useMemo(() => {
    const m = new Map<string, any>();
    memberships.forEach((x) => m.set(x.user_id, x));
    return m;
  }, [memberships]);

  useEffect(() => {
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return (window.location.href = "/login");

      const { data: myProf } = await supabase.from("profiles").select("role").eq("id", auth.user.id).single();
      if (!myProf || myProf.role !== "coach") return (window.location.href = "/home");

      const { data: studs } = await supabase.from("profiles").select("*").eq("role", "aluno").order("name", { ascending: true });
      setStudents((studs ?? []) as any);

      const { data: pays } = await supabase
        .from("payments")
        .select("id,user_id,amount,status,reference_month,approved_at,note,plans(name)")
        .order("reference_month", { ascending: false });

      setPayments((pays ?? []) as any);

      const { data: membs } = await supabase
        .from("memberships")
        .select("user_id,end_date,status,plans(name)")
        .eq("status", "active");

      setMemberships((membs ?? []) as any);
    })();
  }, []);

  async function approvePayment(paymentId: string, approve: boolean) {
    const note = prompt("Observação (opcional):") ?? "";
    const res = await fetch("/api/admin/payments/approve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentId, approve, note }),
    });
    const json = await res.json();
    alert(json.message);
    window.location.reload();
  }

  async function generateSessions() {
    const res = await fetch("/api/admin/generate-sessions", { method: "POST" });
    const json = await res.json();
    alert(json.message);
  }

  return (
    <div style={page}>
      <h1 style={{ marginTop: 0 }}>Painel do Coach</h1>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button style={tab === "pagamentos" ? btnPrimary : btnGhost} onClick={() => setTab("pagamentos")}>Pagamentos</button>
        <button style={tab === "alunos" ? btnPrimary : btnGhost} onClick={() => setTab("alunos")}>Alunos</button>
        <button style={tab === "aulas" ? btnPrimary : btnGhost} onClick={() => setTab("aulas")}>Aulas</button>
        <button style={btnGhost} onClick={() => (window.location.href = "/home")}>Voltar</button>
      </div>

      {tab === "pagamentos" ? (
        <div style={card}>
          <div style={{ fontWeight: 900 }}>Pendentes</div>
          <div style={{ marginTop: 12, display: "grid", gap: 10 }}>
            {payments.filter((p) => p.status === "pending").map((p) => {
              const aluno = studentsById.get(p.user_id);
              return (
                <div key={p.id} style={row}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 900 }}>{aluno?.name ?? p.user_id}</div>
                    <div style={{ opacity: 0.8, fontSize: 13 }}>
                      Plano: {(p as any).plans?.name ?? "—"} • Ref: {p.reference_month} • Valor: R$ {p.amount}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button style={btnPrimary} onClick={() => approvePayment(p.id, true)}>Aprovar</button>
                    <button style={btnSecondary} onClick={() => approvePayment(p.id, false)}>Rejeitar</button>
                  </div>
                </div>
              );
            })}
            {payments.filter((p) => p.status === "pending").length === 0 ? (
              <div style={{ opacity: 0.7 }}>Nenhum pagamento pendente.</div>
            ) : null}
          </div>
        </div>
      ) : null}

      {tab === "alunos" ? (
        <div style={card}>
          <div style={{ fontWeight: 900 }}>Alunos</div>
          <div style={{ marginTop: 12, display: "grid", gap: 10 }}>
            {students.map((s) => {
              const m = activeByUser.get(s.id);
              const venc = m?.end_date ?? "—";
              const status = m ? "ATIVO" : "ATRASADO";
              const wa = s.whatsapp ? `https://wa.me/55${String(s.whatsapp).replace(/\D/g, "")}` : null;

              return (
                <div key={s.id} style={row}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 900 }}>{s.name}</div>
                    <div style={{ opacity: 0.8, fontSize: 13 }}>
                      Status: <b>{status}</b> • Venc: {venc} • Plano: {(m as any)?.plans?.name ?? "—"}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button style={btnSecondary} onClick={() => (window.location.href = `/coach/aluno?id=${s.id}`)}>Ver perfil</button>
                    {wa ? <a style={btnSecondary as any} href={wa} target="_blank" rel="noreferrer">WhatsApp</a> : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {tab === "aulas" ? (
        <div style={card}>
          <div style={{ fontWeight: 900 }}>Aulas</div>
          <div style={{ opacity: 0.75, marginTop: 6 }}>Gere sessões dos próximos 14 dias.</div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
            <button style={btnPrimary} onClick={generateSessions}>Gerar sessões (14 dias)</button>
            <button style={btnSecondary} onClick={() => (window.location.href = "/coach/sessoes")}>Ver sessões</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
