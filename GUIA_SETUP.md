# 🎮 Guía de instalación — Ranking Steam

## Lo que vas a necesitar

| Herramienta | Para qué sirve | Costo |
|---|---|---|
| Node.js | Correr la app | Gratis |
| Cuenta Supabase | Base de datos | Gratis |
| Steam API Key | Sincronizar librerías | Gratis |

---

## Paso 1 — Instalar Node.js

1. Entrá a https://nodejs.org
2. Descargá la versión **LTS** (la recomendada)
3. Instalala con los valores por defecto
4. Verificá abriendo una terminal y escribiendo:
   ```
   node --version
   ```
   Debería mostrar algo como `v20.x.x`

---

## Paso 2 — Crear la base de datos en Supabase

1. Entrá a https://supabase.com y creá una cuenta gratuita
2. Hacé clic en **"New project"**
   - Poné el nombre que quieras (ej: `ranking-steam`)
   - Elegí una contraseña segura para la base de datos (guardala)
   - Región: elegí la más cercana (ej: South America)
3. Esperá ~2 minutos a que se cree el proyecto
4. En el menú izquierdo entrá a **SQL Editor**
5. Ejecutá el siguiente SQL (copiá y pegá todo):

```sql
-- Tabla de participantes
CREATE TABLE IF NOT EXISTS participants (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL DEFAULT 'Jugador',
  avatar_url TEXT DEFAULT '',
  steam_id TEXT,
  country_code TEXT DEFAULT 'US',
  known_appids JSONB DEFAULT '[]',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de compras confirmadas
CREATE TABLE IF NOT EXISTS purchases (
  id SERIAL PRIMARY KEY,
  participant_id INTEGER REFERENCES participants(id) ON DELETE CASCADE,
  game_name TEXT NOT NULL,
  game_appid INTEGER,
  game_image TEXT DEFAULT '',
  price DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de trofeos mensuales
CREATE TABLE IF NOT EXISTS trophies (
  id SERIAL PRIMARY KEY,
  participant_id INTEGER REFERENCES participants(id) ON DELETE CASCADE,
  month INTEGER NOT NULL,
  year INTEGER NOT NULL,
  position INTEGER NOT NULL,
  total_spent DECIMAL(10,2) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de compras pendientes de aprobación
CREATE TABLE IF NOT EXISTS pending_purchases (
  id SERIAL PRIMARY KEY,
  participant_id INTEGER REFERENCES participants(id) ON DELETE CASCADE,
  game_name TEXT NOT NULL,
  game_appid INTEGER,
  game_image TEXT,
  price DECIMAL(10,2) DEFAULT 0,
  currency TEXT DEFAULT 'USD',
  detected_at TIMESTAMP DEFAULT NOW()
);

-- Habilitar acceso público (la seguridad viene del password de admin en el backend)
ALTER TABLE participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE trophies ENABLE ROW LEVEL SECURITY;
ALTER TABLE pending_purchases ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public_read_participants" ON participants FOR SELECT USING (true);
CREATE POLICY "public_write_participants" ON participants FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "public_read_purchases" ON purchases FOR SELECT USING (true);
CREATE POLICY "public_write_purchases" ON purchases FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "public_read_trophies" ON trophies FOR SELECT USING (true);
CREATE POLICY "public_write_trophies" ON trophies FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "public_read_pending" ON pending_purchases FOR SELECT USING (true);
CREATE POLICY "public_write_pending" ON pending_purchases FOR ALL USING (true) WITH CHECK (true);
```

6. Hacé clic en **Run** (o Ctrl+Enter)

### Obtener las credenciales de Supabase

1. En el menú izquierdo entrá a **Project Settings → API**
2. Copiá estos dos valores (los vas a necesitar en el Paso 4):
   - **Project URL** → empieza con `https://xxxx.supabase.co`
   - **anon public key** → clave larga que empieza con `eyJ...`

---

## Paso 3 — Obtener tu Steam API Key

1. Entrá a https://steamcommunity.com/dev/apikey
2. Iniciá sesión con tu cuenta de Steam
3. En "Domain Name" poné: `localhost`
4. Aceptá los términos y hacé clic en **Register**
5. Copiá la clave que aparece (la vas a necesitar en el Paso 4)

---

## Paso 4 — Configurar el proyecto

1. Abrí la carpeta del proyecto en tu explorador de archivos
2. Encontrá el archivo `.env.example` y **copialo** como `.env.local`
   - En Windows: clic derecho → Copiar → Pegar → renombralo a `.env.local`
   - En Mac/Linux: en la terminal: `cp .env.example .env.local`
3. Abrí `.env.local` con cualquier editor de texto (Notepad, VS Code, etc.)
4. Completá los valores con lo que obtuviste en los pasos anteriores:

```
NEXT_PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...tu-clave-larga...
STEAM_API_KEY=XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
ADMIN_PASSWORD=elegí-una-contraseña-segura
```

5. Guardá el archivo

---

## Paso 5 — Agregar los participantes

1. Volvé al **SQL Editor** de Supabase
2. Ejecutá esto reemplazando los datos con los de tu grupo:

```sql
-- Reemplazá nombre, avatar y steam_id de cada participante
-- Para obtener el steam_id: https://steamid.io (pegá la URL del perfil)
-- country_code: AR=Argentina, UY=Uruguay, US=Estados Unidos, etc.

INSERT INTO participants (name, avatar_url, steam_id, country_code) VALUES
  ('LUCHASO', '/avatars/lucho.png', '76561199020291136', 'UY'),
  ('Adolf rizler (Tia marta)', 'public/avatars/maxi.png', '76561199138317354', 'UY'),
  ('Zero (Hicler)', 'public/avatars/mateo.png', '76561199246403262', 'UY'),
  ('penejorge640', 'public/avatars/sandro.png', '76561199629009939', 'UY'),
  ('matteofr39', 'public/avatars/ferra.png', '76561199796460805', 'UY');
```

> **Nota sobre los avatares:** Podés poner fotos en la carpeta `public/avatars/` con los nombres que uses arriba. O usá URLs directas de imágenes (ej: de Steam o Discord).

> **Cómo conseguir el Steam ID:** Entrá a https://steamid.io, pegá la URL del perfil de Steam de cada persona (ej: `https://steamcommunity.com/id/nombredeusuario`) y copiá el valor que dice **steamID64**.

> **Importante:** Los perfiles de Steam deben ser **públicos** para que la sincronización funcione. Cada jugador debe ir a su perfil de Steam → Editar perfil → Configuración de privacidad → y poner **Juegos** en "Público".

---

## Paso 6 — Instalar dependencias y arrancar

Abrí una terminal en la carpeta del proyecto y ejecutá:

```bash
# Instalar dependencias (solo la primera vez)
npm install

# Arrancar la app
npm run dev
```

Abrí tu navegador en: **http://localhost:3000**

---

## Paso 7 — Primera sincronización con Steam

1. Abrí la app en el navegador
2. Hacé clic en el ícono de candado (🔒) para iniciar sesión como admin
3. Usá la contraseña que pusiste en `ADMIN_PASSWORD`
4. Hacé clic en el botón **"Sync Steam"**
5. La primera vez va a registrar todos los juegos actuales como **baseline** (no los agrega como compras, solo los memoriza)
6. A partir de ahora, cada vez que alguien compre un juego nuevo en Steam y hagas sync, aparecerá como **pendiente** para que vos lo apruebes

---

## Sincronización automática (opcional)

Como estás corriendo localmente, el cron automático de Vercel no funciona. Para sincronizar automáticamente tenés dos opciones:

**Opción A — Manual:** Entrá a la app y hacé clic en Sync Steam cuando quieras actualizar.

**Opción B — Tarea programada en Windows:**
1. Abrí el "Programador de tareas" de Windows
2. Creá una tarea nueva que ejecute cada día:
   ```
   curl -X POST http://localhost:3000/api/steam/sync
   ```

**Opción B — Cron en Mac/Linux:**
Ejecutá `crontab -e` y agregá:
```
0 8 * * * curl -X POST http://localhost:3000/api/steam/sync
```
(Sincroniza todos los días a las 8am, mientras la app esté corriendo)

---

## Funcionamiento del ranking

- **El Consejo** (top 3): Los que más gastaron ese mes 🏆
- **La zona media**: El resto de participantes
- **El Sótano de la Vergüenza** (último): El que menos gastó 💀

Al hacer clic en "Cerrar mes" (como admin), se guardan los trofeos del mes actual y el ranking sigue acumulando para el siguiente mes.

---

## Problemas frecuentes

**La app no carga / error de Supabase**
- Verificá que `.env.local` tenga los valores correctos sin espacios extra
- Reiniciá la app con `npm run dev`

**La sync de Steam no detecta juegos nuevos**
- Verificá que el perfil de Steam sea público
- El Steam ID debe ser el número de 17 dígitos (steamID64), no el nombre de usuario
- La primera sync siempre crea el baseline, los juegos nuevos aparecen en la segunda sync

**No veo los avatares**
- Asegurate de que las imágenes estén en `public/avatars/` con el nombre exacto que pusiste en la base de datos

---

## Estructura de archivos importante

```
rankingSteam/
├── .env.local          ← Tu configuración (NO compartir)
├── .env.example        ← Ejemplo de configuración
├── public/
│   └── avatars/        ← Fotos de los participantes
├── app/
│   ├── page.tsx        ← Página principal
│   └── api/            ← Backend / rutas de la API
└── GUIA_SETUP.md       ← Esta guía
```
