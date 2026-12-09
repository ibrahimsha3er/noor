import type { Metadata } from "next";

export const metadata: Metadata = { title: "404 · NOOR" };

/** Catches paths outside /ar and /en, where the locale layout does not exist yet. */
export default function RootNotFound() {
  return (
    <html lang="ar" dir="rtl">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#FBF8F1",
          color: "#0A1A2B",
          fontFamily: "system-ui, 'Segoe UI', Tahoma, sans-serif",
          padding: "24px",
        }}
      >
        <div style={{ maxWidth: "30rem", textAlign: "center" }}>
          <p style={{ margin: 0, fontSize: "11px", letterSpacing: "0.18em", color: "#B28A41" }}>404</p>
          <h1 style={{ margin: "12px 0 0", fontSize: "1.3rem" }}>الصفحة غير موجودة / Page not found</h1>
          <p style={{ margin: "10px 0 0", fontSize: "0.9rem", color: "#4a5560", lineHeight: 1.7 }}>
            الرابط ده مش موجود في نور. اختار النسخة العربية أو الإنجليزية.
          </p>
          <div style={{ marginTop: "20px", display: "flex", gap: "10px", justifyContent: "center", flexWrap: "wrap" }}>
            <a
              href="/ar"
              style={{
                borderRadius: "999px",
                background: "#0E4F3C",
                color: "#fff",
                padding: "10px 20px",
                fontSize: "0.85rem",
                textDecoration: "none",
              }}
            >
              النسخة العربية
            </a>
            <a
              href="/en"
              style={{
                borderRadius: "999px",
                border: "1px solid #d8d3c6",
                color: "#0A1A2B",
                padding: "10px 20px",
                fontSize: "0.85rem",
                textDecoration: "none",
              }}
            >
              English
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
