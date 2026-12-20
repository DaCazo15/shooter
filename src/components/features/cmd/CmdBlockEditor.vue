<script setup>
import { computed } from 'vue'
import { useCmdStore } from '../../../stores/cmdStore'

const props = defineProps({
  bloqueId: { type: String, required: true }
})

const cmdStore = useCmdStore()
const bloque = computed(() => cmdStore.bloquesWeb.find(b => b.id === props.bloqueId))
</script>

<template>
  <div v-if="bloque" class="space-y-4">
    <div class="flex items-center justify-between p-3 rounded-xl bg-brand-surface border border-brand-border">
      <div class="flex items-center gap-2">
        <i :class="bloque.icono || 'bi bi-layers'" class="text-brand-primary"></i>
        <span class="text-xs font-bold text-brand-ink">{{ bloque.tipo }}</span>
      </div>
      <label class="inline-flex items-center gap-2 text-xs font-bold text-brand-ink cursor-pointer">
        <input
          type="checkbox"
          :checked="bloque.activo"
          @change="cmdStore.toggleBloqueWeb(bloque.id)"
          class="w-4 h-4 accent-brand-primary rounded"
        />
        <span>Visible</span>
      </label>
    </div>

    <!-- Bloque Cinta -->
    <div v-if="bloque.id === 'cinta'" class="space-y-3">
      <div>
        <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Mensaje de la Cinta</label>
        <input
          :value="bloque.contenido.texto"
          @input="cmdStore.actualizarContenidoBloque('cinta', { texto: $event.target.value })"
          type="text"
          placeholder="Envíos a todo el país..."
          class="w-full px-3 py-2 text-xs bg-white border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none"
        />
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Fondo (Hex)</label>
          <input
            :value="bloque.contenido.bgColor"
            @input="cmdStore.actualizarContenidoBloque('cinta', { bgColor: $event.target.value })"
            type="text"
            placeholder="#18181B"
            class="w-full px-3 py-2 text-xs bg-white border border-brand-border rounded-xl"
          />
        </div>
        <div>
          <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Texto (Hex)</label>
          <input
            :value="bloque.contenido.textColor"
            @input="cmdStore.actualizarContenidoBloque('cinta', { textColor: $event.target.value })"
            type="text"
            placeholder="#F9F9F6"
            class="w-full px-3 py-2 text-xs bg-white border border-brand-border rounded-xl"
          />
        </div>
      </div>
    </div>

    <!-- Bloque Hero -->
    <div v-else-if="bloque.id === 'hero'" class="space-y-3">
      <div>
        <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Título Principal (Hero)</label>
        <input
          :value="bloque.contenido.titulo"
          @input="cmdStore.actualizarContenidoBloque('hero', { titulo: $event.target.value })"
          type="text"
          placeholder="Piezas que cuentan historias"
          class="w-full px-3 py-2 text-xs bg-white border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary font-bold"
        />
      </div>

      <div>
        <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Subtítulo / Bajada</label>
        <textarea
          :value="bloque.contenido.subtitulo"
          @input="cmdStore.actualizarContenidoBloque('hero', { subtitulo: $event.target.value })"
          rows="3"
          class="w-full px-3 py-2 text-xs bg-white border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary"
        ></textarea>
      </div>

      <div>
        <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Texto del Botón Principal</label>
        <input
          :value="bloque.contenido.textoBoton"
          @input="cmdStore.actualizarContenidoBloque('hero', { textoBoton: $event.target.value })"
          type="text"
          class="w-full px-3 py-2 text-xs bg-white border border-brand-border rounded-xl"
        />
      </div>

      <div>
        <label class="block text-xs font-bold text-gray-700 uppercase mb-1">URL de Imagen de Fondo</label>
        <input
          :value="bloque.contenido.imagenFondo"
          @input="cmdStore.actualizarContenidoBloque('hero', { imagenFondo: $event.target.value })"
          type="url"
          placeholder="https://images.unsplash.com/..."
          class="w-full px-3 py-2 text-xs bg-white border border-brand-border rounded-xl"
        />
      </div>

      <label class="flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer pt-1">
        <input
          type="checkbox"
          :checked="bloque.contenido.mostrarBotonWhatsApp"
          @change="cmdStore.actualizarContenidoBloque('hero', { mostrarBotonWhatsApp: $event.target.checked })"
          class="accent-brand-primary rounded"
        />
        <span>Mostrar botón de WhatsApp en portada</span>
      </label>
    </div>

    <!-- Bloque Carrusel -->
    <div v-else-if="bloque.id === 'carrusel'" class="space-y-3">
      <div>
        <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Título de la Sección</label>
        <input
          :value="bloque.contenido.titulo"
          @input="cmdStore.actualizarContenidoBloque('carrusel', { titulo: $event.target.value })"
          type="text"
          class="w-full px-3 py-2 text-xs bg-white border border-brand-border rounded-xl"
        />
      </div>
      <div>
        <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Subtítulo</label>
        <input
          :value="bloque.contenido.subtitulo"
          @input="cmdStore.actualizarContenidoBloque('carrusel', { subtitulo: $event.target.value })"
          type="text"
          class="w-full px-3 py-2 text-xs bg-white border border-brand-border rounded-xl"
        />
      </div>
    </div>

    <!-- Bloque Catálogo -->
    <div v-else-if="bloque.id === 'catalogo'" class="space-y-3">
      <div>
        <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Título del Catálogo</label>
        <input
          :value="bloque.contenido.titulo"
          @input="cmdStore.actualizarContenidoBloque('catalogo', { titulo: $event.target.value })"
          type="text"
          class="w-full px-3 py-2 text-xs bg-white border border-brand-border rounded-xl font-bold"
        />
      </div>
      <div class="space-y-2 pt-1">
        <label class="flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer">
          <input
            type="checkbox"
            :checked="bloque.contenido.mostrarBuscador"
            @change="cmdStore.actualizarContenidoBloque('catalogo', { mostrarBuscador: $event.target.checked })"
            class="accent-brand-primary rounded"
          />
          <span>Activar buscador en tiempo real</span>
        </label>
        <label class="flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer">
          <input
            type="checkbox"
            :checked="bloque.contenido.mostrarFiltros"
            @change="cmdStore.actualizarContenidoBloque('catalogo', { mostrarFiltros: $event.target.checked })"
            class="accent-brand-primary rounded"
          />
          <span>Filtros por categoría</span>
        </label>
      </div>
    </div>

    <!-- Bloque CTA -->
    <div v-else-if="bloque.id === 'cta'" class="space-y-3">
      <div>
        <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Título del CTA</label>
        <input
          :value="bloque.contenido.titulo"
          @input="cmdStore.actualizarContenidoBloque('cta', { titulo: $event.target.value })"
          type="text"
          class="w-full px-3 py-2 text-xs bg-white border border-brand-border rounded-xl font-bold"
        />
      </div>
      <div>
        <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Descripción de la propuesta</label>
        <textarea
          :value="bloque.contenido.descripcion"
          @input="cmdStore.actualizarContenidoBloque('cta', { descripcion: $event.target.value })"
          rows="2"
          class="w-full px-3 py-2 text-xs bg-white border border-brand-border rounded-xl"
        ></textarea>
      </div>
      <div>
        <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Texto del Botón</label>
        <input
          :value="bloque.contenido.textoBoton"
          @input="cmdStore.actualizarContenidoBloque('cta', { textoBoton: $event.target.value })"
          type="text"
          class="w-full px-3 py-2 text-xs bg-white border border-brand-border rounded-xl"
        />
      </div>
    </div>
  </div>
</template>
