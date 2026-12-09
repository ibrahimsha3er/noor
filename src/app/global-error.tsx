"use client";

/**
 * Last-resort boundary: it replaces the root layout, so it ships its own
 * html/body and inline styles (the app stylesheet may not be loaded here).
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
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
        <div style={{ maxWidth: "32rem", textAlign: "center" }}>
          <p style={{ margin: 0, fontSize: "11px", letterSpacing: "0.18em", color: "#B28A41" }}>NOOR</p>
          <h1 style={{ margin: "12px 0 0", fontSize: "1.35rem" }}>حصل خطأ غير متوقع / Something went wrong</h1>
          <p style={{ margin: "10px 0 0", fontSize: "0.9rem", lineHeight: 1.7, color: "#4a5560" }}>
            الصفحة مش قدرت تكمل تحميل. جرّب تحديثها تاني.
            <br />
            The page could not finish loading. Try loading it again.
          </p>
          <div style={{ marginTop: "20px", display: "flex", gap: "10px", justifyContent: "center", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={reset}
              style={{
                border: 0,
                borderRadius: "999px",
                background: "#0E4F3C",
                color: "#fff",
                padding: "10px 20px",
                fontSize: "0.85rem",
                cursor: "pointer",
              }}
            >
              جرّب تاني / Retry
            </button>
            <a
              href="/ar"
              style={{
                borderRadius: "999px",
                border: "1px solid #d8d3c6",
                color: "#0A1A2B",
                padding: "10px 20px",
                fontSize: "0.85rem",
                textDecoration: "none",
              }}
            >
              الرئيسية / Home
            </a>
          </div>
          {error.digest && (
            <p dir="ltr" style={{ marginTop: "16px", fontSize: "11px", color: "#7b8794" }}>
              ref: {error.digest}
            </p>
          )}
        </div>
      </body>
    </html>
  );
}
