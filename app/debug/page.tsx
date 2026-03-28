"use client";

import { useEffect, useState } from "react";

export default function DebugPage() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncLoading, setSyncLoading] = useState(false);
  const [syncResult, setSyncResult] = useState<unknown>(null);

  useEffect(() => {
    fetch("/api/debug")
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  async function runSync() {
    setSyncLoading(true);
    setSyncResult(null);
    try {
      const res = await fetch("/api/steam/sync", { method: "POST" });
      const result = await res.json();
      setSyncResult(result);
    } catch (e) {
      setSyncResult({ error: String(e) });
    }
    setSyncLoading(false);
  }

  const s: React.CSSProperties = {
    fontFamily: "monospace",
    background: "#0f0f1a",
    color: "#e2e8f0",
    minHeight: "100vh",
    padding: "2rem",
  };
  const card: React.CSSProperties = {
    background: "#1a1a2e",
    border: "1px solid #2d2d44",
    borderRadius: "12px",
    padding: "1.5rem",
    marginBottom: "1.5rem",
  };
  const title: React.CSSProperties = {
    color: "#7c6aff",
    fontSize: "1rem",
    fontWeight: "bold",
    marginBottom: "1rem",
    textTransform: "uppercase",
    letterSpacing: "0.1em",
  };
  const pre: React.CSSProperties = {
    background: "#0a0a14",
    padding: "1rem",
    borderRadius: "8px",
    overflowX: "auto",
    fontSize: "0.85rem",
    lineHeight: "1.6",
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
  };
  const btn: React.CSSProperties = {
    background: "#4f46e5",
    color: "white",
    border: "none",
    borderRadius: "8px",
    padding: "0.75rem 1.5rem",
    cursor: "pointer",
    fontSize: "0.95rem",
    fontWeight: "bold",
  };

  function renderValue(val: unknown): string {
    if (typeof val === "string") return val;
    return JSON.stringify(val, null, 2);
  }

  return (
    <div style={s}>
      <h1 style={{ color: "#a78bfa", marginBottom: "0.5rem", fontFamily: "sans-serif" }}>
        🔧 Diagnóstico — Ranking Steam
      </h1>
      <p style={{ color: "#94a3b8", marginBottom: "2rem", fontFamily: "sans-serif" }}>
        Esta página verifica que todo esté correctamente configurado.
      </p>

      {loading && <p style={{ color: "#94a3b8" }}>Cargando diagnóstico...</p>}

      {data && (
        <>
          {/* Variables de entorno */}
          <div style={card}>
            <div style={title}>📋 Variables de entorno</div>
            <pre style={pre}>{renderValue(data.env)}</pre>
          </div>

          {/* Supabase */}
          <div style={card}>
            <div style={title}>🗄️ Supabase — Participantes</div>
            <pre style={pre}>{renderValue(data.supabase)}</pre>
          </div>

          {/* Steam */}
          <div style={card}>
            <div style={title}>🎮 Steam API — Librerías</div>
            <pre style={pre}>{renderValue(data.steam)}</pre>
            {data.steam_api_key_valida && (
              <pre style={{ ...pre, marginTop: "0.5rem" }}>{renderValue(data.steam_api_key_valida)}</pre>
            )}
            <div style={{ marginTop: "1rem" }}>
              <p style={{ color: "#94a3b8", fontFamily: "sans-serif", fontSize: "0.9rem", marginBottom: "0.75rem" }}>
                ⚠️ Si ves "primera_sync_hecha: false" en algún participante, la primera sync solo crea el
                baseline. Los juegos nuevos aparecen a partir de la segunda sync.
              </p>
              <button style={btn} onClick={runSync} disabled={syncLoading}>
                {syncLoading ? "⏳ Sincronizando..." : "▶ Correr sync de Steam ahora"}
              </button>
            </div>
            {syncResult && (
              <pre style={{ ...pre, marginTop: "1rem", borderLeft: "3px solid #7c6aff" }}>
                {renderValue(syncResult)}
              </pre>
            )}
          </div>

          {/* Pending */}
          <div style={card}>
            <div style={title}>📥 Compras pendientes</div>
            <pre style={pre}>{renderValue(data.pending_purchases)}</pre>
          </div>
        </>
      )}

      <div style={{ ...card, borderColor: "#3d3d5c" }}>
        <div style={title}>📖 Cómo interpretar los resultados</div>
        <ul style={{ color: "#94a3b8", fontFamily: "sans-serif", fontSize: "0.9rem", lineHeight: "2" }}>
          <li>✅ = OK, todo bien</li>
          <li>❌ = Error, hay algo que corregir</li>
          <li>⚠️ = Advertencia, revisar</li>
          <li><strong style={{ color: "#e2e8f0" }}>primera_sync_hecha: false</strong> → Ese participante nunca fue sincronizado. La primera sync registra el baseline, no agrega compras. Hacé sync una vez más para detectar juegos nuevos.</li>
          <li><strong style={{ color: "#e2e8f0" }}>Perfil privado o sin juegos</strong> → El perfil de Steam del jugador no es público. Debe ir a Steam → Editar perfil → Privacidad → Juegos: Público.</li>
          <li><strong style={{ color: "#e2e8f0" }}>Steam API Key inválida</strong> → Revisá el valor de STEAM_API_KEY en tu .env.local</li>
        </ul>
      </div>

      <p style={{ color: "#475569", fontFamily: "sans-serif", fontSize: "0.8rem" }}>
        ⚠️ Esta página es solo para diagnóstico. Una vez que todo funcione podés borrar la carpeta{" "}
        <code>app/debug/</code> si querés.
      </p>
    </div>
  );
}
