"use client";

import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { page, card, btnPrimary, btnGhost, input } from "@/app/_ui/styles";

export default function CheckinPage() {
  const params = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
  const sessionFromUrl = params.get("sessionId") ?? "";

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [sessionId, setSessionId] = useState(sessionFromUrl);
  const [msg, setMsg] = useState("");
  const [scanning, setScanning] = useState(false);

  useEffect(() => setSessionId(sessionFromUrl), [sessionFromUrl]);

  async function doCheckin(id: string) {
    setMsg("");
    const res = await fetch("/api/bookings/checkin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: id }),
    });
    const json = await res.json();
    setMsg(json.message);
  }

  async function startScan() {
    setMsg("");
    if (!videoRef.current) return;
    setScanning(true);

    const reader = new BrowserMultiFormatReader();
    try {
      const result = await reader.decodeOnceFromVideoDevice(undefined, videoRef.current);
      const text = result.getText();

      try {
        const u = new URL(text);
        const sid = u.searchParams.get("sessionId");
        if (sid) {
          setSessionId(sid);
          await doCheckin(sid);
        } else setMsg("QR inválido (sem sessionId).");
      } catch {
        setSessionId(text);
        await doCheckin(text);
      }
    } catch {
      setMsg("Não consegui ler o QR. Tente novamente.");
    } finally {
      setScanning(false);
    }
  }

  return (
    <div style={page}>
      <h1 style={{ marginTop: 0 }}>Check-in</h1>
      <div style={{ opacity: 0.75 }}>Permitido de <b>30 min antes</b> até <b>5 min após</b> o início.</div>

      <div style={card}>
        <div style={{ fontWeight: 900 }}>Ler QR</div>
        <video ref={videoRef} style={{ width: "100%", borderRadius: 14, marginTop: 10, background: "#000" }} />
        <button style={{ ...btnPrimary, marginTop: 10, width: "100%" }} onClick={startScan} disabled={scanning}>
          {scanning ? "Lendo..." : "Escanear QR"}
        </button>
      </div>

      <div style={card}>
        <div style={{ fontWeight: 900 }}>Ou colar Session ID</div>
        <input style={{ ...input, marginTop: 10 }} value={sessionId} onChange={(e) => setSessionId(e.target.value)} placeholder="sessionId" />
        <button style={{ ...btnPrimary, marginTop: 10, width: "100%" }} onClick={() => doCheckin(sessionId)} disabled={!sessionId}>
          Confirmar check-in
        </button>
      </div>

      {msg ? <div style={card}>{msg}</div> : null}

      <button style={{ ...btnGhost, marginTop: 14 }} onClick={() => (window.location.href = "/home")}>Voltar</button>
    </div>
  );
}
