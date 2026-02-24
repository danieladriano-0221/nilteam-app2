"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { page, card, row, btnPrimary, btnSecondary, btnGhost } from "@/app/_ui/styles";

type Session = { id: string; starts_at: string; capacity: number; class_templates?: { modalidade: string } };
type Booking = { session_id: string; status: string };

export default function Agenda() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [booked, setBooked] = useState<Map<string, Booking>>(new Map());

  const nowISO = useMemo(() => new Date().toISOString(), []);

  useEffect(() => {
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return (window.location.href = "/login");

      const { data: sess } = await supabase
        .from("class_sessions")
        .select("id,starts_at,capacity,class_templates(modalidade)")
        .gte("starts_at", nowISO)
        .order("starts_at", { ascending: true })
        .limit(200);

      setSessions((sess ?? []) as any);

      const { data: b } = await supabase
        .from("bookings")
        .select("session_id,status")
        .eq("user_id", auth.user.id)
        .in("status", ["booked", "waitlist"]);

      const map = new Map<string, any>();
      (b ?? []).forEach((x: any) => map.set(x.session_id, x));
      setBooked(map);
    })();
  }, [nowISO]);

  async function reserve(sessionId: string) {
    const res = await fetch("/api/bookings/reserve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId }),
    });
    const json = await res.json();
    alert(json.message);
    window.location.reload();
  }

  async function cancel(sessionId: string) {
    const res = await fetch("/api/bookings/cancel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId }),
    });
    const json = await res.json();
    alert(json.message);
    window.location.reload();
  }

  return (
    <div style={page}>
      <h1 style={{ marginTop: 0 }}>Agenda</h1>
      <div style={{ opacity: 0.75 }}>Capacidade 20. Cancelamento até 2h antes. Check-in -30min até +5min.</div>

      <div style={{ marginTop: 12, display: "grid", gap: 10 }}>
        {sessions.map((s) => {
          const mod = (s as any).class_templates?.modalidade ?? "Aula";
          const dt = new Date(s.starts_at).toLocaleString("pt-BR");
          const mine = booked.get(s.id);

          return (
            <div key={s.id} style={row}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 900 }}>{mod}</div>
                <div style={{ opacity: 0.8, fontSize: 13 }}>{dt}</div>
              </div>

              {!mine ? (
                <button style={btnPrimary} onClick={() => reserve(s.id)}>Reservar</button>
              ) : mine.status === "booked" ? (
                <button style={btnSecondary} onClick={() => cancel(s.id)}>Cancelar</button>
              ) : (
                <span style={{ opacity: 0.85, fontWeight: 900 }}>Fila</span>
              )}
            </div>
          );
        })}

        {sessions.length === 0 ? <div style={card}>Sem sessões. Coach precisa gerar sessões.</div> : null}
      </div>

      <button style={{ ...btnGhost, marginTop: 14 }} onClick={() => (window.location.href = "/home")}>Voltar</button>
    </div>
  );
}
