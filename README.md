<p align="center">
  <img src="public/logo.png" width="120" height="120" alt="Wanter Logo" />
</p>

<h1 align="center">Wanter 🛒✨</h1>

<p align="center">
  <strong>Business Suite, Taller Manager & Shop Builder Web/Móvil para Creadores y Talleres</strong>
</p>

---

**Wanter** es una plataforma integral de gestión comercial, control de talleres, e-commerce y catálogo digital diseñada para talleres, artesanos, creadores y pequeños negocios. Incluye flujo móvil nativo con **Capacitor** (`Intro → Onboarding → Login/Registro → App`), control de pedidos con anticipos del 50%, comprobantes de WhatsApp y PNG en 1 clic, caja multimoneda, inventario, constructor web/linktree con temas visuales y un **Copiloto Inteligente** local en el cliente.

---

## 🚀 Características Principales

- **Flujo Móvil & Capacitor**: Intro animada, onboarding con configuración inicial de marca/moneda, registro/login y navegación inferior adaptada a móvil.
- **Pedidos, Abonos & Taller**: Control de órdenes personalizadas, anticipos (50%), saldos por cobrar, estados de taller y comprobantes listos para WhatsApp o tarjeta PNG.
- **Caja Rápida & Cuentas Multimoneda**: Registro ágil de ventas y gastos conectado al balance de cuentas en USD, VES, EUR, COP y MXN.
- **Calculadora de Costos & Cotizaciones**: Costeo fraccionado de materia prima (por paquete, unidad o lote), mano de obra, márgenes y envío directo de cotización por WhatsApp.
- **Catálogo, Inventario & Clientes**: Control de productos, insumos con alertas de stock mínimo, proveedores y directorio de clientes.
- **Constructor CMD (Web & Linktree)**: Editor visual con 4 temas de vitrina (*Botánico*, *Atelier Terracota*, *Boutique Rose*, *Minimal Ink*) y subdominio público.
- **Wanter Copilot Local**: Clasificador local de intención (Bag-of-Words + distancia de Levenshtein) con diagnósticos en tiempo real sin dependencias de APIs externas.

---

## 🛠️ Stack Tecnológico

- **Frontend Core**: Vue 3 (`<script setup>`) + Vite 8 + Pinia + Vue Router 4
- **Estilos & UI**: Tailwind CSS v4 (`@theme`), Bootstrap Icons y GSAP
- **Móvil Nativo**: Capacitor (`@capacitor/core`, `@capacitor/android`, `@capacitor/splash-screen`, `@capacitor/status-bar`)
- **Backend / Datos**: Firebase Authentication & Cloud Firestore
- **Calidad**: Vitest + Vue Test Utils, ESLint + Prettier, TypeScript (`vue-tsc`)

---

## ⚙️ Variables de Entorno

Crea un archivo `.env.local` en la raíz a partir de `.env.example`:

```env
VITE_FIRESTORE_API_KEY="tu_api_key_de_firebase"
VITE_FIRESTORE_AUTH_DOMAIN="tu-proyecto.firebaseapp.com"
VITE_FIRESTORE_PROJECT_ID="tu-proyecto-id"
VITE_FIRESTORE_STORAGE_BUCKET="tu-proyecto.firebasestorage.app"
VITE_FIRESTORE_MESSAGING_SENDER_ID="123456789012"
VITE_FIRESTORE_APP_ID="1:123456789012:web:abcdef123456"
VITE_DEMO_MODE=false
```

---

## 💻 Scripts Disponibles

```bash
npm run dev         # Servidor de desarrollo web
npm run build       # Compilación de producción en /dist
npm test            # Ejecutar pruebas unitarias con Vitest
npm run lint        # Auditar código con ESLint
npm run typecheck   # Verificar tipos con vue-tsc
npm run cap:sync    # Compilar /dist y sincronizar con Capacitor
```

---

## 📁 Estructura del Proyecto

```text
├── android/                # Proyecto nativo Android generado por Capacitor
├── assets/                 # Recursos base (icon.png / splash.png) para Capacitor
├── public/                 # Recursos públicos estáticos
├── src/
│   ├── assets/             # Estilos globales y tokens Tailwind v4 (@theme)
│   ├── components/         # Componentes organizados (copiloto, features, layout, profile, public)
│   ├── composables/        # Lógica de negocio reutilizable
│   ├── config/             # Firebase y temas de tienda pública
│   ├── router/             # Rutas, guards y flujo onboarding
│   ├── services/           # Motor local del Copiloto
│   ├── stores/             # Estado global con Pinia (auth, cmd, settings)
│   ├── types/              # Tipos TypeScript y constantes de dominio
│   ├── utils/              # Comprobantes PNG/WhatsApp, subdominios, plataforma y helpers
│   └── views/              # Pantallas auth, onboarding, dashboard y vitrina pública
└── tests/                  # Pruebas unitarias con Vitest
```
