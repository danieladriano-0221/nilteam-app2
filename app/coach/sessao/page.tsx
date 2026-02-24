"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { page, card, row, btnPrimary, btnGhost } from "@/app/_ui/styles";

export default function CoachSessao() {
  const params = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
  const sessionId = params.get("sessionId") ?? "";

  const [mod, setMod] = useState("Aula");
  const [startsAt, setStartsAt] = useState("");
  const [students, setStudents] = useState<Map<string, any>>(new Map());
  const [bookings, setBookings] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);

  const presentSet = useMemo(() => new Set(attendance.map((a) => a.user_id)), [attendance]);

  useEffect(() => {
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return (window.location.href = "/login");

      const { data: prof } = await supabase.from("profiles").select("role").eq("id", auth.user.id).single();
      if (!prof || prof.role !== "coach") return (window.location.href = "/home");

      const { data: sess } = await supabase
        .from("class_sessions")
        .select("id, starts_at, class_templates(modalidade)")
        .eq("id", sessionId)
        .single();

      if (sess) {
        setMod((sess as any).class_templates?.modalidade ?? "Aula");
        setStartsAt(new Date(sess.starts_at).toLocaleString("pt-BR"));
      }

      const { data: studs } = await supabase.from("profiles").select("id,name,whatsapp").eq("role", "aluno");
      const map = new Map<string, any>();
      (studs ?? []).forEach((s: any) => map.set(s.id, s));
      setStudents(map);

      const { data: b } = await supabase
        .from("bookings")
        .select("user_id,status,created_at")
        .eq("session_id", sessionId)
        .in("status", ["booked", "waitlist"])
        .order("created_at", { ascending: true });

      setBookings((b ?? []) as any);

      const { data: a } = await supabase
        .from("attendance")
        .select("user_id,checked_in_at,method")
        .eq("session_id", sessionId)
        .order("checked_in_at", { ascending: true });

      setAttendance((a ?? []) as any);
    })();
  }, [sessionId]);

  async function markManual(userId: string) {
    const res = await fetch("/api/admin/attendance/manual", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, userId }),
    });
    const json = await res.json();
    alert(json.message);
    window.location.reload();
  }

  const booked = bookings.filter((b) => b.status === "booked");
  const wait = bookings.filter((b) => b.status === "waitlist");

  return (
    <div style={page}>
      <h1 style={{ marginTop: 0 }}>Sessão</h1>
      <div style={{ opacity: 0.8 }}>{mod}</div>
      <div style={{ opacity: 0.75 }}>{startsAt}</div>

      <div style={{ marginTop: 12, display: "grid", gap: 10 }}>
        <div style={card}>
          <div style={{ fontWeight: 900 }}>Reservados ({booked.length})</div>
          <div style={{ marginTop: 10, display: "grid", gap: 8 }}>
            {booked.map((b) => {
              const s = students.get(b.user_id);
              const present = presentSet.has(b.user_id);
              return (
                <div key={b.user_id} style={row}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 900 }}>{s?.name ?? b.user_id}</div>
                    <div style={{ opacity: 0.75, fontSize: 12 }}>{present ? "Presente" : "Ausente"}</div>
                  </div>
                  {!present ? <button style={btnPrimary} onClick={() => markManual(b.user_id)}>Marcar presença</button> : <span style={{ fontWeight: 900 }}>OK</span>}
                </div>
              );
            })}
            {booked.length === 0 ? <div style={{ opacity: 0.7 }}>Sem reservas.</div> : null}
          </div>
        </div>

        <div style={card}>
          <div style={{ fontWeight: 900 }}>Fila ({wait.length})</div>
          <div style={{ marginTop: 10, display: "grid", gap: 8 }}>
            {wait.map((b) => {
              const s = students.get(b.user_id);
              return (
                <div key={b.user_id} style={row}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 900 }}>{s?.name ?? b.user_id}</div>
                    <div style={{ opacity: 0.75, fontSize: 12 }}>Fila de espera</div>
                  </div>
                </div>
              );
            })}
            {wait.length === 0 ? <div style={{ opacity: 0.7 }}>Sem fila.</div> : null}
          </div>
        </div>

        <div style={card}>
          <div style={{ fontWeight: 900 }}>Presenças registradas ({attendance.length})</div>
          <div style={{ marginTop: 10, display: "grid", gap: 8 }}>
            {attendance.map((a) => {
              const s = students.get(a.user_id);
              return (
                <div key={a.user_id} style={row}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 900 }}>{s?.name ?? a.user_id}</div>
                    <div style={{ opacity: 0.75, fontSize: 12 }}>
                      {new Date(a.checked_in_at).toLocaleString("pt-BR")} • {a.method}
                    </div>
                  </div>
                </div>
              );
            })}
            {attendance.length === 0 ? <div style={{ opacity: 0.7 }}>Ainda ninguém fez check-in.</div> : null}
          </div>
        </div>
      </div>

      <button style={{ ...btnGhost, marginTop: 14 }} onClick={() => (window.location.href = "/coach/sessoes")}>Voltar</button>
    </div>
  );
}
