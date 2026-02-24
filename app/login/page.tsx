"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { page, card, btnPrimary, btnSecondary, input } from "@/app/_ui/styles";

export default function Login() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [name, setName] = useState("");

  async function ensureProfile(userId: string) {
    const { data: existing } = await supabase.from("profiles").select("id").eq("id", userId).maybeSingle();
    if (!existing) {
      await supabase.from("profiles").insert({ id: userId, name: name || "Aluno", role: "aluno" });
    }
  }

  async function handle() {
    if (!email || !pass) return alert("Preencha email e senha.");

    if (mode === "signup") {
      if (!name) return alert("Coloque seu nome.");
      const { data, error } = await supabase.auth.signUp({ email, password: pass });
      if (error) return alert(error.message);
      if (data.user) await ensureProfile(data.user.id);
      alert("Conta criada. Agora faça login.");
      setMode("login");
      return;
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password: pass });
    if (error) return alert(error.message);
    if (data.user) await ensureProfile(data.user.id);
    window.location.href = "/home";
  }

  return (
    <div style={page}>
      <h1 style={{ marginTop: 0 }}>{mode === "login" ? "Entrar" : "Criar conta"}</h1>

      <div style={card}>
        {mode === "signup" ? (
          <>
            <div style={{ fontWeight: 900 }}>Nome</div>
            <input style={{ ...input, marginTop: 8 }} value={name} onChange={(e) => setName(e.target.value)} placeholder="Seu nome" />
            <div style={{ height: 12 }} />
          </>
        ) : null}

        <div style={{ fontWeight: 900 }}>Email</div>
        <input style={{ ...input, marginTop: 8 }} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@exemplo.com" />

        <div style={{ height: 12 }} />

        <div style={{ fontWeight: 900 }}>Senha</div>
        <input style={{ ...input, marginTop: 8 }} type="password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="********" />

        <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
          <button style={btnPrimary} onClick={handle}>
            {mode === "login" ? "Entrar" : "Criar conta"}
          </button>
          <button style={btnSecondary} onClick={() => setMode(mode === "login" ? "signup" : "login")}>
            {mode === "login" ? "Criar conta" : "Já tenho conta"}
          </button>
        </div>
      </div>
    </div>
  );
}
