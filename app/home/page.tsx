"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { page, card, btnSecondary, btnGhost } from "@/app/_ui/styles";

function NavCard({ title, desc, href }: { title: string; desc: string; href: string }) {
  return (
    <a href={href} style={{ ...card, textDecoration: "none", color: "#fff", display: "block" }}>
      <div style={{ fontWeight: 900, fontSize: 16 }}>{title}</div>
      <div style={{ opacity: 0.75, marginTop: 6 }}>{desc}</div>
    </a>
  );
}

export default function Home() {
  const [role, setRole] = useState<string>("aluno");
  const [name, setName] = useState<string>("");

  useEffect(() => {
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return (window.location.href = "/login");

      const { data: prof } = await supabase.from("profiles").select("name,role").eq("id", auth.user.id).single();
      setRole(prof?.role || "aluno");
      setName(prof?.name || "");
    })();
  }, []);

  async function logout() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  return (
    <div style={page}>
      <h1 style={{ marginTop: 0 }}>Nil Team</h1>
      <div style={{ opacity: 0.8 }}>Olá, {name || "!"}</div>

      <NavCard title="Agenda" desc="Reservar aulas e fila" href="/agenda" />
      <NavCard title="Check-in" desc="Escanear QR e marcar presença" href="/checkin" />
      <NavCard title="Mensalidade" desc="Pix e status do plano" href="/mensalidade" />
      <NavCard title="Minhas reservas" desc="Ver/cancelar reservas" href="/minhas-reservas" />

      {role === "coach" ? <NavCard title="Painel do Coach" desc="Pagamentos, alunos e aulas" href="/coach" /> : null}

      <div style={card}>
        <button style={btnSecondary} onClick={() => alert("PWA: no celular, use 'Adicionar à tela inicial'.")}>
          Como instalar o app
        </button>
        <button style={{ ...btnGhost, marginLeft: 10 }} onClick={logout}>Sair</button>
      </div>
    </div>
  );
}
