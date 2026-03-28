#!/usr/bin/env node
/**
 * Script de setup — Ranking Steam
 * Uso: node scripts/setup-participantes.js
 * 
 * Este script te ayuda a agregar participantes a la base de datos
 * interactivamente desde la terminal.
 */

const readline = require("readline");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function ask(question) {
  return new Promise((resolve) => rl.question(question, resolve));
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  console.log("\n🎮 Setup de participantes — Ranking Steam\n");
  console.log("Este script inserta los participantes en tu base de datos Supabase.");
  console.log("Asegurate de haber configurado .env.local antes de continuar.\n");

  // Load env
  require("fs")
    .readdirSync(".")
    .includes(".env.local") || console.warn("⚠️  No encontré .env.local — asegurate de crearlo primero.\n");

  try {
    require("dotenv").config({ path: ".env.local" });
  } catch {
    // dotenv may not be installed, try manual parse
    try {
      const fs = require("fs");
      const env = fs.readFileSync(".env.local", "utf-8");
      for (const line of env.split("\n")) {
        const [key, ...val] = line.split("=");
        if (key && val.length) process.env[key.trim()] = val.join("=").trim();
      }
    } catch {}
  }

  const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!SUPABASE_URL || !SUPABASE_KEY || SUPABASE_URL.includes("TU-PROYECTO")) {
    console.error("❌ No encontré las credenciales de Supabase en .env.local");
    console.error("   Completá NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY\n");
    rl.close();
    return;
  }

  const headers = {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    "Content-Type": "application/json",
  };

  // Check existing participants
  const existing = await fetch(`${SUPABASE_URL}/rest/v1/participants?select=id,name`, { headers });
  const existingData = await existing.json();

  if (existingData.length > 0) {
    console.log("📋 Participantes actuales en la base de datos:");
    existingData.forEach((p) => console.log(`   - ${p.name} (id: ${p.id})`));
    const confirm = await ask("\n¿Querés agregar más participantes? (s/n): ");
    if (confirm.toLowerCase() !== "s") {
      console.log("\n✅ Listo. Podés editar los participantes directamente en Supabase.");
      rl.close();
      return;
    }
  }

  const countStr = await ask("\n¿Cuántos participantes querés agregar? (1-8): ");
  const count = Math.min(8, Math.max(1, parseInt(countStr) || 1));

  const participants = [];

  console.log('\n📝 Para el Steam ID, entrá a https://steamid.io y pegá la URL del perfil.');
  console.log('   El Steam ID es el número de 17 dígitos (steamID64).\n');
  console.log('🌍 Códigos de país comunes: UY=Uruguay, AR=Argentina, US=EEUU, CL=Chile, BR=Brasil\n');

  for (let i = 1; i <= count; i++) {
    console.log(`--- Participante ${i} ---`);
    const name = await ask("  Nombre: ");
    const steamId = await ask("  Steam ID (64-bit, ej: 76561198000000000): ");
    const country = await ask("  País (ej: UY, AR, US) [Enter = UY]: ") || "UY";
    const avatarUrl = await ask("  URL de avatar (Enter para dejar vacío): ") || "";

    participants.push({
      name: name.trim(),
      steam_id: steamId.trim() || null,
      country_code: country.trim().toUpperCase(),
      avatar_url: avatarUrl.trim(),
      known_appids: [],
    });
    console.log();
  }

  console.log("\n📤 Insertando en Supabase...\n");

  let ok = 0;
  let fail = 0;

  for (const p of participants) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/participants`, {
      method: "POST",
      headers: { ...headers, Prefer: "return=minimal" },
      body: JSON.stringify(p),
    });

    if (res.ok) {
      console.log(`   ✅ ${p.name} agregado`);
      ok++;
    } else {
      const err = await res.text();
      console.log(`   ❌ Error con ${p.name}: ${err}`);
      fail++;
    }
    await sleep(200);
  }

  console.log(`\n🎉 Listo! ${ok} participante(s) agregado(s)${fail > 0 ? `, ${fail} con error` : ""}.`);
  console.log("\nPróximos pasos:");
  console.log("  1. Corré la app:  npm run dev");
  console.log("  2. Abrí:          http://localhost:3000");
  console.log("  3. Iniciá sesión como admin y hacé la primera sync de Steam\n");

  rl.close();
}

main().catch((e) => {
  console.error("Error:", e.message);
  rl.close();
});
