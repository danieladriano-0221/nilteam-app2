"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { page, card, row, btnSecondary, btnGhost } from "@/app/_ui/styles";

export default function MinhasReservas() {
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return (window.location.href = "/login");

      const { data } = await supabase
        .from("bookings")
        .select("id,status,created_at,class_sessions(id,starts_at,class_templates(modalidade))")
        .eq("user_id", auth.user.id)
        .in("status", ["booked", "waitlist"])
        .order("created_at", { ascending: false });

      setItems((data ?? []) as any);
    })();
  }, []);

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
      <h1 style={{ marginTop: 0 }}>Minhas reservas</h1>

      <div style={{ marginTop: 12, display: "grid", gap: 10 }}>
        {items.map((b) => {
          const sess = (b as any).class_sessions;
          const mod = sess?.class_templates?.modalidade ?? "Aula";
          const dt = sess?.starts_at ? new Date(sess.starts_at).toLocaleString("pt-BR") : "—";

          return (
            <div key={b.id} style={row}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 900 }}>{mod}</div>
                <div style={{ opacity: 0.8, fontSize: 13 }}>{dt}</div>
              </div>
              <span style={{ opacity: 0.85, fontWeight: 900 }}>{b.status === "booked" ? "Reservado" : "Fila"}</span>
              {sess?.id ? <button style={btnSecondary} onClick={() => cancel(sess.id)}>Cancelar</button> : null}
            </div>
          );
        })}
        {items.length === 0 ? <div style={card}>Sem reservas ativas.</div> : null}
      </div>

      <button style={{ ...btnGhost, marginTop: 14 }} onClick={() => (window.location.href = "/home")}>Voltar</button>
    </div>
  );
}
