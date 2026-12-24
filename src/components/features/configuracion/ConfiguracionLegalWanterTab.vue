<script setup>
import { ref } from 'vue'

const seccionAbierta = ref('terminos')

const documentos = [
  {
    id: 'terminos',
    titulo: 'Términos y Condiciones de Uso de Wanter',
    icono: 'bi-file-earmark-text-fill',
    contenido: [
      'Wanter es una plataforma de gestión operativa, financiera y escaparate web diseñada para emprendedores y comercios independientes.',
      'Cada comercio es el único responsable de la exactitud de sus precios, cálculos de costos, inventarios, cumplimiento de pedidos y textos legales publicados hacia sus clientes en *.wanterz.com.',
      'Las funciones asistidas por inteligencia artificial (Wanter AI, Minuta IA y auditoría de cálculo) son herramientas de apoyo operativo y requieren conexión a internet; el usuario debe validar toda cifra antes de comprometer ventas o entregas.',
      'El abuso de solicitudes automatizadas, intento de suplantación de subdominios o publicación de contenido ilícito faculta la suspensión de la cuenta.'
    ]
  },
  {
    id: 'privacidad',
    titulo: 'Política de Privacidad & Tratamiento de Datos',
    icono: 'bi-shield-lock-fill',
    contenido: [
      'Wanter recopila únicamente los datos necesarios para operar tu negocio: cuenta (correo, nombre, empresa, documento fiscal opcional, teléfono), registros operativos y archivos cargados en tu catálogo o perfil.',
      'En modo sin conexión, tus registros operativos se almacenan localmente en tu dispositivo (IndexedDB) y se sincronizan cifrados por HTTPS al recuperar internet.',
      'Los permisos de cámara y micrófono se solicitan únicamente cuando decides escanear códigos/fotos o grabar minutas de reuniones; Wanter no graba en segundo plano ni vende información a terceros.',
      'Puedes exportar tus datos o eliminar tu cuenta de forma permanente en cualquier momento desde la pestaña Cuenta de Configuración.'
    ]
  },
  {
    id: 'propiedad',
    titulo: 'Subdominios, Marca & Propiedad Intelectual',
    icono: 'bi-globe2',
    contenido: [
      'Todos tus productos, fotografías, listas de clientes, diseños de tarjetas y contenido de marca siguen siendo propiedad exclusiva de tu negocio.',
      'Al eliminar tu cuenta se libera el subdominio asignado (<empresa>.wanterz.com) y se borran tus archivos asociados en almacenamiento.'
    ]
  }
]
</script>

<template>
  <div class="space-y-3">
    <div
      v-for="doc in documentos"
      :key="doc.id"
      class="bg-white rounded-2xl border border-brand-border shadow-xs overflow-hidden"
    >
      <button
        type="button"
        @click="seccionAbierta = seccionAbierta === doc.id ? '' : doc.id"
        class="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-brand-surface/70 transition cursor-pointer"
      >
        <div class="flex items-center gap-2.5 min-w-0">
          <i :class="['bi text-base text-brand-primary shrink-0', doc.icono]"></i>
          <span class="text-sm font-bold text-brand-ink">{{ doc.titulo }}</span>
        </div>
        <i
          class="bi text-xs text-gray-500 transition-transform"
          :class="seccionAbierta === doc.id ? 'bi-chevron-up' : 'bi-chevron-down'"
        ></i>
      </button>

      <div
        v-if="seccionAbierta === doc.id"
        class="px-5 pb-4 pt-1 border-t border-brand-surface space-y-2 text-xs text-gray-600 leading-relaxed"
      >
        <p v-for="(parrafo, idx) in doc.contenido" :key="idx">
          {{ parrafo }}
        </p>
      </div>
    </div>

    <p class="text-[11px] text-gray-400 px-1">
      Los textos legales públicos dirigidos a los compradores de tu tienda web se configuran directamente desde el módulo <strong>CMD Builder &gt; Legal</strong>.
    </p>
  </div>
</template>
