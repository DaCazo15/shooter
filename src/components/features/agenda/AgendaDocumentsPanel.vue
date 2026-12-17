<script setup>
import { ref, reactive, watch } from 'vue'
import { TIPOS_DOCUMENTO, TIPOS_BLOQUE } from './agendaConstants'

const props = defineProps({
  documentos: { type: Array, default: () => [] },
  pedidos: { type: Array, default: () => [] },
  clientes: { type: Array, default: () => [] }
})

const emit = defineEmits(['save-doc', 'delete-doc'])

const filtroTipo = ref('todos')
const activeDocId = ref('')
const guardando = ref(false)

const editor = reactive({
  id: '',
  titulo: '',
  tipo: 'sop',
  icono: 'bi-diagram-3',
  bloques: [],
  pedidoId: '',
  clienteId: '',
  favorito: false
})

const cargarEnEditor = (doc) => {
  if (!doc) {
    editor.id = ''
    editor.titulo = 'Nuevo SOP / Documento'
    editor.tipo = 'sop'
    editor.icono = 'bi-diagram-3'
    editor.bloques = [
      { id: `b_${Date.now()}`, tipo: 'h2', texto: 'Objetivo o Materiales', hecho: false },
      { id: `b_${Date.now() + 1}`, tipo: 'parrafo', texto: '', hecho: false }
    ]
    editor.pedidoId = ''
    editor.clienteId = ''
    editor.favorito = false
    activeDocId.value = ''
    return
  }
  activeDocId.value = doc.id
  editor.id = doc.id
  editor.titulo = doc.titulo
  editor.tipo = doc.tipo
  editor.icono = doc.icono
  editor.bloques = JSON.parse(JSON.stringify(doc.bloques || []))
  editor.pedidoId = doc.pedidoId || ''
  editor.clienteId = doc.clienteId || ''
  editor.favorito = Boolean(doc.favorito)
}

watch(
  () => props.documentos,
  (list) => {
    if (!activeDocId.value && list.length > 0) {
      cargarEnEditor(list[0])
    }
  },
  { immediate: true }
)

const addBlock = (tipo) => {
  editor.bloques.push({
    id: `b_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    tipo,
    texto: tipo === 'separador' ? '---' : '',
    hecho: false
  })
}

const moveBlock = (idx, dir) => {
  const next = idx + dir
  if (next < 0 || next >= editor.bloques.length) return
  const [b] = editor.bloques.splice(idx, 1)
  editor.bloques.splice(next, 0, b)
}

const guardar = async () => {
  if (!editor.titulo.trim()) return
  guardando.value = true
  try {
    await emit('save-doc', {
      id: editor.id || undefined,
      titulo: editor.titulo,
      tipo: editor.tipo,
      icono: TIPOS_DOCUMENTO.find(t => t.id === editor.tipo)?.icon || 'bi-journal-text',
      bloques: JSON.parse(JSON.stringify(editor.bloques)),
      pedidoId: editor.pedidoId || null,
      clienteId: editor.clienteId || null,
      favorito: editor.favorito
    })
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
    <!-- Lista lateral tipo Notion -->
    <aside class="lg:col-span-4 bg-white rounded-3xl border border-brand-border p-4 space-y-4 shadow-xs">
      <div class="flex items-center justify-between gap-2">
        <h3 class="text-xs font-extrabold uppercase tracking-wider text-gray-500">
          Documentos &amp; SOPs
        </h3>
        <button
          type="button"
          @click="cargarEnEditor(null)"
          class="px-3 py-1.5 rounded-xl bg-brand-primary text-white text-xs font-bold cursor-pointer"
        >
          + Nuevo
        </button>
      </div>

      <select
        v-model="filtroTipo"
        class="w-full px-3 py-2 rounded-xl bg-brand-surface border border-brand-border text-xs font-bold"
      >
        <option value="todos">Todos los tipos</option>
        <option v-for="tp in TIPOS_DOCUMENTO" :key="tp.id" :value="tp.id">{{ tp.label }}</option>
      </select>

      <div class="space-y-2 max-h-96 overflow-y-auto">
        <div
          v-for="doc in documentos.filter(d => filtroTipo === 'todos' || d.tipo === filtroTipo)"
          :key="doc.id"
          class="p-3 rounded-2xl border flex items-center justify-between gap-2 transition"
          :class="activeDocId === doc.id ? 'border-brand-primary bg-brand-primary-soft/50' : 'border-brand-border hover:bg-brand-surface'"
        >
          <button
            type="button"
            @click="cargarEnEditor(doc)"
            class="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
          >
            <i :class="['bi text-brand-primary', doc.icono]"></i>
            <div class="min-w-0">
              <p class="text-xs font-extrabold text-brand-ink truncate">{{ doc.titulo }}</p>
              <p class="text-[10px] text-gray-400">
                {{ doc.bloques?.length || 0 }} bloques
                <span v-if="doc.clienteId || doc.pedidoId">· Vinculado</span>
              </p>
            </div>
          </button>

          <button
            type="button"
            @click="$emit('delete-doc', doc.id)"
            class="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
            aria-label="Eliminar documento"
          >
            <i class="bi bi-trash text-xs"></i>
          </button>
        </div>

        <p v-if="documentos.length === 0" class="text-xs text-gray-400 text-center py-6">
          Crea SOPs del taller, recetarios o acuerdos vinculados a tus clientes.
        </p>
      </div>
    </aside>

    <!-- Editor de bloques -->
    <div class="lg:col-span-8 bg-white rounded-3xl border border-brand-border p-5 space-y-4 shadow-xs">
      <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-brand-border">
        <input
          v-model="editor.titulo"
          type="text"
          placeholder="Título del documento..."
          class="flex-1 text-lg font-extrabold text-brand-ink bg-transparent focus:outline-none min-w-48"
        />

        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="editor.favorito = !editor.favorito"
            class="p-2 rounded-xl border border-brand-border cursor-pointer"
            :class="editor.favorito ? 'text-amber-500 bg-amber-50' : 'text-gray-400'"
            title="Marcar favorito"
          >
            <i class="bi bi-star-fill"></i>
          </button>
          <button
            type="button"
            :disabled="guardando"
            @click="guardar"
            class="px-4 py-2 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold cursor-pointer"
          >
            <i class="bi bi-cloud-check-fill mr-1"></i>Guardar nota
          </button>
        </div>
      </div>

      <!-- Propiedades y Relaciones -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-2xl bg-brand-surface border border-brand-border">
        <div>
          <label class="block text-[10px] font-extrabold uppercase text-gray-500 mb-1">Tipo</label>
          <select v-model="editor.tipo" class="w-full px-2.5 py-1.5 rounded-lg border border-brand-border bg-white text-xs font-bold">
            <option v-for="tp in TIPOS_DOCUMENTO" :key="tp.id" :value="tp.id">{{ tp.label }}</option>
          </select>
        </div>
        <div>
          <label class="block text-[10px] font-extrabold uppercase text-gray-500 mb-1">Relacionar con Cliente</label>
          <select v-model="editor.clienteId" class="w-full px-2.5 py-1.5 rounded-lg border border-brand-border bg-white text-xs font-bold">
            <option value="">Ninguno</option>
            <option v-for="cl in clientes" :key="cl.id" :value="cl.id">
              {{ cl.nombre }} {{ cl.apellido }}
            </option>
          </select>
        </div>
        <div>
          <label class="block text-[10px] font-extrabold uppercase text-gray-500 mb-1">Relacionar con Pedido</label>
          <select v-model="editor.pedidoId" class="w-full px-2.5 py-1.5 rounded-lg border border-brand-border bg-white text-xs font-bold">
            <option value="">Ninguno</option>
            <option v-for="ped in pedidos" :key="ped.id" :value="ped.id">
              {{ ped.clienteNombre }} — {{ ped.descripcion.slice(0, 28) }}
            </option>
          </select>
        </div>
      </div>

      <!-- Bloques -->
      <div class="space-y-2.5">
        <div
          v-for="(blk, idx) in editor.bloques"
          :key="blk.id"
          class="group flex items-start gap-2 p-2.5 rounded-2xl border border-transparent hover:border-brand-border hover:bg-brand-surface/50 transition"
        >
          <div class="flex flex-col gap-0.5 opacity-60 group-hover:opacity-100 pt-1">
            <button type="button" @click="moveBlock(idx, -1)" class="text-[10px] text-gray-400 hover:text-brand-ink cursor-pointer">
              <i class="bi bi-chevron-up"></i>
            </button>
            <button type="button" @click="moveBlock(idx, 1)" class="text-[10px] text-gray-400 hover:text-brand-ink cursor-pointer">
              <i class="bi bi-chevron-down"></i>
            </button>
          </div>

          <div class="flex-1">
            <hr v-if="blk.tipo === 'separador'" class="border-brand-border my-2" />

            <input
              v-else-if="blk.tipo === 'h2'"
              v-model="blk.texto"
              type="text"
              placeholder="Encabezado de sección..."
              class="w-full text-base font-extrabold text-brand-ink bg-transparent focus:outline-none"
            />

            <label v-else-if="blk.tipo === 'checklist'" class="flex items-center gap-2">
              <input v-model="blk.hecho" type="checkbox" class="accent-brand-primary" />
              <input
                v-model="blk.texto"
                type="text"
                placeholder="Elemento de checklist..."
                class="flex-1 text-sm bg-transparent focus:outline-none"
                :class="blk.hecho ? 'line-through text-gray-400' : 'text-brand-ink'"
              />
            </label>

            <div
              v-else-if="blk.tipo === 'callout'"
              class="p-3 rounded-xl bg-brand-primary-soft/60 border border-brand-primary/20 flex items-start gap-2"
            >
              <i class="bi bi-lightbulb-fill text-brand-accent mt-0.5"></i>
              <textarea
                v-model="blk.texto"
                rows="2"
                placeholder="Nota destacada, tip o fórmula..."
                class="flex-1 text-xs font-semibold text-brand-ink bg-transparent focus:outline-none"
              ></textarea>
            </div>

            <div v-else-if="blk.tipo === 'lista'" class="flex items-start gap-2">
              <span class="font-extrabold text-brand-primary mt-0.5">•</span>
              <input
                v-model="blk.texto"
                type="text"
                placeholder="Elemento de lista..."
                class="flex-1 text-sm text-brand-ink bg-transparent focus:outline-none"
              />
            </div>

            <textarea
              v-else
              v-model="blk.texto"
              rows="2"
              placeholder="Escribe libremente..."
              class="w-full text-sm text-brand-ink bg-transparent focus:outline-none"
            ></textarea>
          </div>

          <button
            type="button"
            @click="editor.bloques.splice(idx, 1)"
            class="p-1 text-gray-300 hover:text-rose-600 cursor-pointer"
          >
            <i class="bi bi-x-lg text-xs"></i>
          </button>
        </div>
      </div>

      <!-- Barra para añadir bloques -->
      <div class="pt-3 border-t border-brand-border flex flex-wrap gap-1.5">
        <button
          v-for="tb in TIPOS_BLOQUE"
          :key="tb.id"
          type="button"
          @click="addBlock(tb.id)"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-surface border border-brand-border hover:border-brand-primary text-xs font-bold text-brand-ink transition cursor-pointer"
        >
          <i :class="['bi text-brand-primary', tb.icon]"></i>
          <span>+ {{ tb.label }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
