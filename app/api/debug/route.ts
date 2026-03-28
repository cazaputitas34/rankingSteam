import { NextResponse } from "next/server";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const STEAM_API_KEY = process.env.STEAM_API_KEY;

export async function GET() {
  const results: Record<string, unknown> = {};

  // 1. Verificar variables de entorno
  results.env = {
    supabase_url: SUPABASE_URL ? `✅ ${SUPABASE_URL.slice(0, 30)}...` : "❌ No configurada",
    supabase_key: SUPABASE_KEY ? `✅ ${SUPABASE_KEY.slice(0, 20)}...` : "❌ No configurada",
    steam_api_key: STEAM_API_KEY ? `✅ ${STEAM_API_KEY.slice(0, 8)}...` : "❌ No configurada",
    admin_password: process.env.ADMIN_PASSWORD ? "✅ Configurada" : "❌ No configurada",
  };

  // 2. Verificar conexión a Supabase
  if (SUPABASE_URL && SUPABASE_KEY) {
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/participants?select=id,name,steam_id,country_code,known_appids`,
        {
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
          },
          cache: "no-store",
        }
      );
      if (res.ok) {
        const participants = await res.json();
        results.supabase = {
          status: "✅ Conectado",
          participantes: participants.map((p: { id: number; name: string; steam_id: string | null; country_code: string; known_appids: number[] }) => ({
            id: p.id,
            nombre: p.name,
            steam_id: p.steam_id || "❌ Sin Steam ID",
            country_code: p.country_code || "US",
            known_appids_count: Array.isArray(p.known_appids) ? p.known_appids.length : 0,
            primera_sync_hecha: Array.isArray(p.known_appids) && p.known_appids.length > 0,
          })),
        };

        // 3. Verificar Steam API para cada participante con steam_id
        const steamResults = [];
        for (const p of participants.filter((p: { steam_id: string | null }) => p.steam_id)) {
          try {
            const steamRes = await fetch(
              `https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key=${STEAM_API_KEY}&steamid=${p.steam_id}&include_appinfo=true&include_played_free_games=false&format=json`,
              { cache: "no-store" }
            );
            const steamData = await steamRes.json();
            const gameCount = steamData?.response?.games?.length ?? null;
            const isPrivate = steamData?.response && !steamData.response.games && steamData.response.game_count === 0;

            steamResults.push({
              nombre: p.name,
              steam_id: p.steam_id,
              status: !steamRes.ok
                ? `❌ Error HTTP ${steamRes.status}`
                : gameCount === null
                ? "⚠️ Perfil privado o sin juegos"
                : `✅ ${gameCount} juegos encontrados`,
              primera_sync_hecha: Array.isArray(p.known_appids) && p.known_appids.length > 0,
              juegos_conocidos: Array.isArray(p.known_appids) ? p.known_appids.length : 0,
            });
          } catch (e) {
            steamResults.push({
              nombre: p.name,
              steam_id: p.steam_id,
              status: `❌ Error: ${String(e)}`,
            });
          }
        }
        results.steam = steamResults.length > 0 ? steamResults : "⚠️ Ningún participante tiene Steam ID cargado";

      } else {
        const errText = await res.text();
        results.supabase = { status: `❌ Error ${res.status}`, detalle: errText };
      }
    } catch (e) {
      results.supabase = { status: `❌ Error de conexión`, detalle: String(e) };
    }
  } else {
    results.supabase = { status: "❌ Variables de entorno no configuradas" };
  }

  // 4. Verificar Steam API key con una llamada simple
  if (STEAM_API_KEY && (!results.steam || results.steam === "⚠️ Ningún participante tiene Steam ID cargado")) {
    try {
      const testRes = await fetch(
        `https://api.steampowered.com/ISteamWebAPIUtil/GetSupportedAPIList/v1/?key=${STEAM_API_KEY}`,
        { cache: "no-store" }
      );
      results.steam_api_key_valida = testRes.ok ? "✅ Steam API Key válida" : `❌ Steam API Key inválida (HTTP ${testRes.status})`;
    } catch (e) {
      results.steam_api_key_valida = `❌ No se pudo conectar a Steam: ${String(e)}`;
    }
  }

  // 5. Verificar pending_purchases
  if (SUPABASE_URL && SUPABASE_KEY) {
    try {
      const pendRes = await fetch(
        `${SUPABASE_URL}/rest/v1/pending_purchases?select=id,game_name,participant_id`,
        {
          headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
          cache: "no-store",
        }
      );
      if (pendRes.ok) {
        const pending = await pendRes.json();
        results.pending_purchases = `${pending.length} compra(s) pendiente(s) de aprobación`;
      }
    } catch {}
  }

  return NextResponse.json(results, { status: 200 });
}
