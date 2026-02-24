export default function Page() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#0b0b0b", color: "#fff", padding: 18 }}>
      <div style={{ maxWidth: 520 }}>
        <h1 style={{ marginTop: 0 }}>Nil Team</h1>
        <p style={{ opacity: 0.8 }}>
          Abra em <b>/login</b> para entrar.
        </p>
        <a href="/login" style={{ display: "inline-block", padding: "12px 14px", borderRadius: 12, border: "1px solid #333", background: "#fff", color: "#000", fontWeight: 900, textDecoration: "none" }}>
          Ir para Login
        </a>
      </div>
    </main>
  );
}
