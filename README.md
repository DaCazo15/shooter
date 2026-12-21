<p align="center">
  <img src="public/logo.png" width="120" height="120" alt="Wanter Logo" />
</p>

<h1 align="center">Wanter</h1>

<p align="center">
  <strong>Business Suite, Taller Manager, Calculadora IA &amp; Tienda Web/Móvil para Creadores y Emprendedores</strong>
</p>

<p align="center">
  <a href="https://wanterz.com">wanterz.com</a> · Multi-tenant Subdomains (<code>&lt;marca&gt;.wanterz.com</code> / <code>&lt;marca&gt;-link.wanterz.com</code>) · Android APK (Capacitor)
</p>

---

**Wanter** es una plataforma integral de gestión comercial, control de taller, costeo inteligente, POS/contabilidad multimoneda y constructor web/linktree pensada para emprendedores, artesanos, reposterías, tiendas de ropa, regalos y pequeños negocios.

Opera en arquitectura **Cloudflare Workers + Assets** (`wanterz.com` y subdominios dinámicos), **Cloudflare Workers AI** en servidor, **Supabase** (Auth, PostgreSQL con RLS, Storage, Realtime y Edge Functions) y **Capacitor 9** para Android.

---

## Características Principales

- **Flujo Móvil & Android Nativo (`Intro → Onboarding → Auth → App`):**
  - Mascotas e ilustraciones 3D (`.glb` + Meshopt) precargadas desde el inicio con skeleton unificado, respetando `safe-area-inset` para cámaras y barras de estado.
  - Generación de APK nativo ([wanter_v1.0.apk](file:///c:/Users/dcazo/Desktop/1team/android/app/build/outputs/apk/debug/wanter_v1.0.apk)) con permisos nativos de cámara, micrófono y notificaciones.
- **Calculadora Conversacional con Wanter AI:**
  - Flujo guiado tipo chat adaptado por tipo de producto (*único*, *repostería*, *cocina*, *arreglo*, etc.) con historial guardado (máx. 10 borradores locales o vinculados al producto).
  - Conversión automática de unidades de receta y empaque (`mg`, `g`, `kg`, `lb`, `ml`, `l`, `gal`, `mm`, `cm`, `m`, `km`), auditoría JSON en servidor con Cloudflare Workers AI y modal de cotización directa por WhatsApp.
- **Catálogo, Variantes & Reserva de Stock:**
  - Categorías y subcategorías dinámicas por rubro, variantes, fotografía validada (JPG/PNG/WEBP/GIF ≤ 5 MB) y enlace directo al chat de cálculo del producto.
  - Descuento automático de stock reservado cuando entran pedidos web pendientes de pago y restauración automática si el pedido se cancela/elimina.
- **Pedidos, Abonos & Taller:**
  - Gestión de pedidos manuales y pedidos web con abonos (50%), estados de producción en tablero de taller y comprobantes listos para WhatsApp o imagen PNG.
- **POS, Caja Multimoneda & Contabilidad:**
  - Carrito de venta rápido + **Ticket de Venta**, cuentas en múltiples monedas (`USD`, `VES`, `EUR`, `COP`, `MXN`) y exportación contable mensual a Excel (`.xlsx`) mediante `write-excel-file`.
- **Agenda, Calendario, Grabadora de Reuniones & Minutas PDF:**
  - Calendario interactivo, recordatorios locales programados y grabadora de reuniones (máx. 5 min) transcrita con Whisper (`@cf/openai/whisper`) y estructurada por IA en tareas y PDF descargable con marca de agua.
- **Constructor CMD (Sitio Web & Linktree):**
  - Editor visual con paneles laterales desplegables, vista previa en vivo, 4 paletas de diseño, insignia minimalista obligatoria y publicación en `<empresa>.wanterz.com` y `<empresa>-link.wanterz.com`.
- **Autenticación Segura & Notificaciones Híbridas:**
  - Registro con verificación en tiempo real de nombre único de empresa (`verificar_nombre_empresa`) y sugerencias automáticas.
  - Confirmación de correo, recuperación de contraseña con enlaces temporales (`/recuperar`), registro de eventos de seguridad (`security_audit_logs`) y switch rojo/verde de alertas locales + Push FCM (`device_tokens` + `send-push-notification`).

---

## Stack Tecnológico

| Capa | Tecnologías |
| :--- | :--- |
| **Frontend** | Vue 3 (`<script setup>`), Vite 8, Pinia + `pinia-plugin-persistedstate`, Vue Router 4, Tailwind CSS v4, Bootstrap Icons, GSAP |
| **3D, Export & Scanner** | `@google/model-viewer` + `meshopt_decoder.js`, `jspdf`, `write-excel-file`, `html5-qrcode`, `qrcode` |
| **Edge & IA** | Cloudflare Workers + Assets (`worker/index.js`), Cloudflare Workers AI (`@cf/meta/llama-3.1-8b-instruct-fast`, `@cf/openai/whisper`) |
| **Backend & Datos** | Supabase (PostgreSQL + RLS + `CHECK` constraints, Auth, Storage `wanter-media`, Realtime, Edge Functions, `pg_net`) |
| **Móvil Nativo** | Capacitor 9 (`@capacitor/android`, `local-notifications`, `push-notifications`, `splash-screen`, `status-bar`) |
| **Calidad & Tests** | Vitest + `happy-dom` + `@vue/test-utils`, Playwright, ESLint, Prettier, `vue-tsc` |

---

## Seguridad Implementada

- **HTTPS y TLS estricto:** Redirección `http → https` (`301`), TLS 1.2+, TLS 1.3 y HSTS (`max-age=31536000; includeSubDomains`).
- **Cabeceras HTTP en Worker:** `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` y `Cross-Origin-Opener-Policy`.
- **CORS y Rate Limiting:** Orígenes restringidos explícitamente (`wanterz.com`, `*.wanterz.com`, `localhost`, `capacitor://localhost`); protección WAF + límite deslizante por IP (`429` + `Retry-After`) y autenticación Bearer JWT de Supabase obligatoria en `/api/copilot`.
- **Base de Datos y Storage:** RLS por usuario, restricciones `CHECK` en servidor, límites de subida de 5 MB y solo imágenes raster seguras en `wanter-media`, auditoría automática en `security_audit_logs` y build sin sourcemaps (`sourcemap: false`).

---

## Variables de Entorno y Configuración

Crea `.env.local` a partir de `.env.example` para desarrollo local del frontend:

```env
VITE_SUPABASE_URL="https://tu-proyecto.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="tu_publishable_key"
VITE_DEMO_MODE=false
```

Variables y bindings de servidor en Cloudflare (`wrangler.jsonc` / Dashboard):
- Binding `AI`: Cloudflare Workers AI
- Binding `ASSETS`: bundle compilado en `./dist` (`run_worker_first: true`)
- Vars: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `CLOUDFLARE_AI_MODEL`

---

## Scripts Disponibles

```bash
npm run dev         # Servidor de desarrollo local (Vite)
npm run build       # Compilación de producción en /dist (sin sourcemaps)
npm run preview     # Previsualización local de /dist
npm test            # Ejecutar suite unitaria con Vitest
npm run lint        # Linter con ESLint
npm run typecheck   # Verificación de tipos con vue-tsc
npm run cap:sync    # Compilar /dist y sincronizar proyecto Android (Capacitor)
```

Para compilar el APK debug en Windows (requiere JDK de Android Studio):

```powershell
$env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr'
cd android
.\gradlew.bat assembleDebug
# Salida: android/app/build/outputs/apk/debug/wanter_v1.0.apk
```

---

## Estructura del Proyecto

```text
├── android/                  # Proyecto Android nativo (Capacitor)
├── api/
│   └── copilotCore.js        # Lógica compartida del endpoint /api/copilot (CORS, Auth JWT, Workers AI / Whisper)
├── worker/
│   └── index.js              # Entrada Cloudflare Worker (cabeceras CSP/HSTS, rate limit, enrutamiento SPA/API)
├── public/
│   ├── libs/                 # meshopt_decoder.js auto-hospedado
│   ├── models/               # Escenas y mascotas 3D (.glb)
│   └── images/3d/            # Renders y vistas previas 3D
├── supabase/
│   ├── functions/            # Edge Functions (send-push-notification FCM)
│   └── migrations/           # Esquema SQL, RLS, RPCs, triggers y hardening de seguridad
├── src/
│   ├── components/           # Componentes modulares (agenda, calculadora, catalogo, cmd, copiloto, layout, ui...)
│   ├── composables/          # Lógica reutilizable (storage, notificaciones, model preloader, pedidos, cuentas...)
│   ├── config/               # Cliente Supabase, categorías de catálogo, nichos y temas CMD
│   ├── router/               # Rutas públicas, autenticadas, /recuperar y subdominios
│   ├── services/             # Cliente HTTP Copilot y motor local de respaldo
│   ├── stores/               # Pinia stores (authStore, cartStore, cmdStore, settingsStore)
│   ├── utils/                # Subdominios, comprobantes, recuperación de chunks y helpers de plataforma
│   └── views/                # Vistas Intro, Onboarding, Auth, Dashboard y vitrina pública
├── tests/                    # Pruebas unitarias Vitest
├── vite.config.js            # Configuración Vite (manualChunks, sourcemap: false)
└── wrangler.jsonc            # Configuración de Cloudflare Worker & Assets
```
