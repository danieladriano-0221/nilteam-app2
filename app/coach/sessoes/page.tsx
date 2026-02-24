"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { page, card, btnPrimary, btnSecondary, btnGhost } from "@/app/_ui/styles";

export default function CoachSessions() {
  const [sessions, setSessions] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return (window.location.href = "/login");

      const { data: prof } = await supabase.from("profiles").select("role").eq("id", auth.user.id).single();
      if (!prof || prof.role !== "coach") return (window.location.href = "/home");

      const now = new Date().toISOString();
      const { data: sess } = await supabase
        .from("class_sessions")
        .select("id, starts_at, class_templates(modalidade)")
        .gte("starts_at", now)
        .order("starts_at", { ascending: true })
        .limit(200);

      setSessions((sess ?? []) as any);
    })();
  }, []);

  return (
    <div style={page}>
      <h1 style={{ marginTop: 0 }}>Sessões (próximas)</h1>
      <div style={{ opacity: 0.75 }}>Abra QR na TV/tablet ou imprima.</div>

      <div style={{ marginTop: 12, display: "grid", gap: 10 }}>
        {sessions.map((s) => (
          <div key={s.id} style={card}>
            <div style={{ fontWeight: 900 }}>{(s as any).class_templates?.modalidade ?? "Aula"}</div>
            <div style={{ opacity: 0.8, fontSize: 13 }}>{new Date(s.starts_at).toLocaleString("pt-BR")}</div>
            <div style={{ marginTop: 10, display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button style={btnPrimary} onClick={() => (window.location.href = `/coach/qr?sessionId=${s.id}`)}>Ver QR</button>
              <button style={btnSecondary} onClick={() => (window.location.href = `/coach/sessao?sessionId=${s.id}`)}>Lista de presença</button>
            </div>
          </div>
        ))}
      </div>

      <button style={{ ...btnGhost, marginTop: 14 }} onClick={() => (window.location.href = "/coach")}>Voltar</button>
    </div>
  );
}
