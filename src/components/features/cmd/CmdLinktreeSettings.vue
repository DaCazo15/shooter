<script setup>
import { computed } from 'vue'
import { useCmdStore } from '../../../stores/cmdStore'
import { buildPublicStoreLinks, isWanterzHost } from '../../../utils/subdomain'

const cmdStore = useCmdStore()
const storeLinks = computed(() => buildPublicStoreLinks(cmdStore.tituloSitio || cmdStore.subdominio))
const enDominioWanterz = computed(() => isWanterzHost())

const tituloPerfil = computed({
  get: () => cmdStore.linktree.tituloPerfil || cmdStore.linktree.titulo || '',
  set: (val) => {
    cmdStore.linktree.tituloPerfil = val
    cmdStore.linktree.titulo = val
  }
})

const biografia = computed({
  get: () => cmdStore.linktree.biografia || cmdStore.linktree.bio || '',
  set: (val) => {
    cmdStore.linktree.biografia = val
    cmdStore.linktree.bio = val
  }
})

const iconosDisponibles = [
  { valor: 'bi bi-whatsapp', etiqueta: 'WhatsApp' },
  { valor: 'bi bi-instagram', etiqueta: 'Instagram' },
  { valor: 'bi bi-tiktok', etiqueta: 'TikTok' },
  { valor: 'bi bi-facebook', etiqueta: 'Facebook' },
  { valor: 'bi bi-telegram', etiqueta: 'Telegram' },
  { valor: 'bi bi-bag-heart', etiqueta: 'Catálogo / Tienda' },
  { valor: 'bi bi-globe', etiqueta: 'Sitio Web' },
  { valor: 'bi bi-envelope', etiqueta: 'Correo' },
  { valor: 'bi bi-telephone', etiqueta: 'Teléfono' },
  { valor: 'bi bi-link-45deg', etiqueta: 'Enlace General' }
]
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between gap-2">
      <p class="text-[11px] text-gray-500">Diseño, encabezado y botones para tus redes.</p>
      <a
        v-if="enDominioWanterz"
        :href="storeLinks.linktreeUrl"
        target="_blank"
        rel="noopener noreferrer"
        class="text-xs font-bold text-brand-primary hover:underline inline-flex items-center gap-1 px-2.5 py-1 bg-brand-surface-alt rounded-lg shrink-0"
      >
        <i class="bi bi-box-arrow-up-right"></i>
        <span>Abrir</span>
      </a>
      <router-link
        v-else
        :to="{ name: 'public-linktree', params: { subdominio: storeLinks.slug } }"
        target="_blank"
        class="text-xs font-bold text-brand-primary hover:underline inline-flex items-center gap-1 px-2.5 py-1 bg-brand-surface-alt rounded-lg shrink-0"
      >
        <i class="bi bi-box-arrow-up-right"></i>
        <span>Abrir</span>
      </router-link>
    </div>

    <!-- Ajustes Principales -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <label class="block text-[11px] font-bold text-gray-700 uppercase mb-1">Título del Perfil</label>
        <input
          v-model="tituloPerfil"
          type="text"
          placeholder="Nombre de tu negocio"
          class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl font-bold"
        />
      </div>

      <div>
        <label class="block text-[11px] font-bold text-gray-700 uppercase mb-1">URL del Avatar / Foto</label>
        <input
          v-model="cmdStore.linktree.avatarUrl"
          type="text"
          placeholder="https://..."
          class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl font-medium"
        />
      </div>

      <div class="sm:col-span-2">
        <label class="block text-[11px] font-bold text-gray-700 uppercase mb-1">Biografía corta</label>
        <textarea
          v-model="biografia"
          rows="2"
          placeholder="Breve descripción..."
          class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl"
        ></textarea>
      </div>

      <div>
        <label class="block text-[11px] font-bold text-gray-700 uppercase mb-1">Color Fondo</label>
        <div class="flex items-center gap-2">
          <input
            type="color"
            v-model="cmdStore.linktree.colorFondo"
            class="w-8 h-8 p-0.5 rounded-lg border border-brand-border cursor-pointer shrink-0"
          />
          <input
            v-model="cmdStore.linktree.colorFondo"
            type="text"
            placeholder="#18181B"
            class="w-full min-w-0 px-2.5 py-2 bg-brand-surface border border-brand-border rounded-xl font-mono text-xs"
          />
        </div>
      </div>

      <div>
        <label class="block text-[11px] font-bold text-gray-700 uppercase mb-1">Color Botones</label>
        <div class="flex items-center gap-2">
          <input
            type="color"
            v-model="cmdStore.linktree.colorBoton"
            class="w-8 h-8 p-0.5 rounded-lg border border-brand-border cursor-pointer shrink-0"
          />
          <input
            v-model="cmdStore.linktree.colorBoton"
            type="text"
            placeholder="#2D5A4C"
            class="w-full min-w-0 px-2.5 py-2 bg-brand-surface border border-brand-border rounded-xl font-mono text-xs"
          />
        </div>
      </div>

      <div class="sm:col-span-2">
        <label class="block text-[11px] font-bold text-gray-700 uppercase mb-1">Color Texto Botones</label>
        <div class="flex items-center gap-2">
          <input
            type="color"
            v-model="cmdStore.linktree.colorTextoBoton"
            class="w-8 h-8 p-0.5 rounded-lg border border-brand-border cursor-pointer shrink-0"
          />
          <input
            v-model="cmdStore.linktree.colorTextoBoton"
            type="text"
            placeholder="#F9F9F6"
            class="w-full min-w-0 px-2.5 py-2 bg-brand-surface border border-brand-border rounded-xl font-mono text-xs"
          />
        </div>
      </div>
    </div>

    <!-- Lista de Enlaces -->
    <div class="space-y-2.5 pt-3 border-t border-brand-border">
      <div class="flex justify-between items-center gap-2">
        <h3 class="text-[11px] font-bold text-gray-700 uppercase tracking-wider">Enlaces del Linktree</h3>
        <button
          type="button"
          @click="cmdStore.agregarEnlaceLinktree"
          class="px-3 py-1.5 bg-brand-primary text-white font-bold text-xs rounded-xl hover:bg-brand-primary-hover transition inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <i class="bi bi-plus-lg"></i>
          <span>Enlace</span>
        </button>
      </div>

      <div
        v-if="!cmdStore.linktree.enlaces || cmdStore.linktree.enlaces.length === 0"
        class="text-center py-5 text-xs text-gray-400 bg-brand-surface rounded-xl border border-dashed border-brand-border"
      >
        No hay enlaces configurados.
      </div>

      <div
        v-for="(enlace, idx) in cmdStore.linktree.enlaces"
        :key="enlace.id || idx"
        class="bg-brand-surface p-2.5 rounded-xl border border-brand-border space-y-2 transition"
        :class="{ 'opacity-60': !enlace.activo }"
      >
        <div class="flex items-center gap-2">
          <input
            type="checkbox"
            v-model="enlace.activo"
            class="w-4 h-4 rounded accent-brand-primary cursor-pointer shrink-0"
            :title="enlace.activo ? 'Visible en Linktree' : 'Oculto en Linktree'"
          />
          <select
            v-model="enlace.icono"
            class="flex-1 min-w-0 px-2.5 py-1.5 bg-white border border-brand-border rounded-lg text-xs font-medium"
          >
            <option v-for="ico in iconosDisponibles" :key="ico.valor" :value="ico.valor">
              {{ ico.etiqueta }}
            </option>
          </select>
          <button
            type="button"
            @click="cmdStore.eliminarEnlaceLinktree(idx)"
            class="text-rose-500 hover:bg-rose-50 p-1.5 rounded-lg transition shrink-0 cursor-pointer"
            title="Eliminar enlace"
          >
            <i class="bi bi-trash text-xs"></i>
          </button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            v-model="enlace.etiqueta"
            type="text"
            placeholder="Texto del botón"
            class="w-full px-2.5 py-1.5 bg-white border border-brand-border rounded-lg text-xs font-medium"
          />
          <input
            v-model="enlace.url"
            type="text"
            placeholder="https://..."
            class="w-full px-2.5 py-1.5 bg-white border border-brand-border rounded-lg text-xs"
          />
        </div>
      </div>
    </div>
  </div>
</template>
