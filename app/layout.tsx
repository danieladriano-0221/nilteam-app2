import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Nil Team",
  description: "App Nil Team",
  manifest: "/manifest.json",
  themeColor: "#0b0b0b",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body style={{ margin: 0, fontFamily: "system-ui, Arial" }}>{children}</body>
    </html>
  );
}
