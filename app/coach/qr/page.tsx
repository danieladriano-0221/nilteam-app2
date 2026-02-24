"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { page, card, btnGhost } from "@/app/_ui/styles";

export default function CoachQR() {
  const params = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
  const sessionId = params.get("sessionId") ?? "";
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [url, setUrl] = useState("");

  useEffect(() => {
    const u = `${window.location.origin}/checkin?sessionId=${sessionId}`;
    setUrl(u);
    if (canvasRef.current && sessionId) {
      QRCode.toCanvas(canvasRef.current, u, { width: 280, margin: 2 });
    }
  }, [sessionId]);

  return (
    <div style={page}>
      <h1 style={{ marginTop: 0 }}>QR Check-in</h1>
      <div style={card}>
        <canvas ref={canvasRef} />
        <div style={{ marginTop: 12, fontSize: 12, opacity: 0.75, wordBreak: "break-all" }}>{url}</div>
      </div>
      <button style={{ ...btnGhost, marginTop: 14 }} onClick={() => (window.location.href = "/coach/sessoes")}>Voltar</button>
    </div>
  );
}
