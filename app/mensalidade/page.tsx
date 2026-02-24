"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { page, card, btnPrimary, btnSecondary, btnGhost, select } from "@/app/_ui/styles";

const PIX_KEY = "11945288130";
const WHATSAPP = "https://wa.me/5511945288130";

export default function Mensalidade() {
  const [active, setActive] = useState(false);
  const [planName, setPlanName] = useState("—");
  const [endDate, setEndDate] = useState("—");
  const [plans, setPlans] = useState<any[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState("");

  const referenceMonth = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
  }, []);

  const selectedPlan = plans.find((p) => p.id === selectedPlanId);

  useEffect(() => {
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return (window.location.href = "/login");

      const { data: memb } = await supabase
        .from("memberships")
        .select("end_date, plans(name)")
        .eq("user_id", auth.user.id)
        .eq("status", "active")
        .order("end_date", { ascending: false })
        .limit(1);

      if (memb && memb[0]) {
        setPlanName((memb[0] as any).plans?.name ?? "—");
        setEndDate(memb[0].end_date);
        const now = new Date();
        const end = new Date(memb[0].end_date + "T23:59:59-03:00");
        setActive(now <= end);
      } else {
        setActive(false);
      }

      const { data: p } = await supabase.from("plans").select("*").order("modalidade", { ascending: true });
      setPlans((p ?? []) as any);
    })();
  }, []);

  async function copyPix() {
    await navigator.clipboard.writeText(PIX_KEY);
    alert("Chave Pix copiada!");
  }

  async function createPendingPayment() {
    if (!selectedPlan) return alert("Selecione um plano.");
    const res = await fetch("/api/payments/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planId: selectedPlan.id, referenceMonth, amount: selectedPlan.total_price }),
    });
    const json = await res.json();
    alert(json.message);
  }

  const msg = encodeURIComponent(`Olá, Nil! Segue comprovante do meu pagamento.\nPlano: ${selectedPlan?.name ?? planName}\nChave Pix: ${PIX_KEY}`);

  return (
    <div style={page}>
      <h1 style={{ marginTop: 0 }}>Mensalidade</h1>

      <div style={card}>
        <div style={{ fontWeight: 900, fontSize: 16 }}>Status: {active ? "ATIVO" : "PENDENTE/ATRASADO"}</div>
        <div style={{ opacity: 0.8, marginTop: 6 }}>Plano atual: {planName}</div>
        <div style={{ opacity: 0.8 }}>Vencimento: {endDate}</div>
        {!active ? <div style={{ marginTop: 10, color: "#ff6b6b", fontWeight: 800 }}>Reservas bloqueadas até regularização.</div> : null}
      </div>

      <div style={card}>
        <div style={{ fontWeight: 900 }}>Pagamento via Pix</div>
        <div style={{ marginTop: 8, fontSize: 18, fontWeight: 900 }}>{PIX_KEY}</div>
        <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
          <button style={btnPrimary} onClick={copyPix}>Copiar chave Pix</button>
          <a style={btnSecondary as any} href={`${WHATSAPP}?text=${msg}`} target="_blank" rel="noreferrer">
            Enviar comprovante (WhatsApp)
          </a>
        </div>
      </div>

      <div style={card}>
        <div style={{ fontWeight: 900 }}>Registrar pagamento (opcional)</div>
        <div style={{ opacity: 0.75, marginTop: 6 }}>Cria um “pendente” para o coach aprovar.</div>

        <select style={{ ...select, marginTop: 10 }} value={selectedPlanId} onChange={(e) => setSelectedPlanId(e.target.value)}>
          <option value="">Selecione um plano…</option>
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} — R$ {p.total_price}
            </option>
          ))}
        </select>

        <button style={{ ...btnPrimary, marginTop: 10 }} onClick={createPendingPayment}>
          Registrar como pendente
        </button>
      </div>

      <button style={{ ...btnGhost, marginTop: 14 }} onClick={() => (window.location.href = "/home")}>Voltar</button>
    </div>
  );
}
