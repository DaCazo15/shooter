<script setup>
import { reactive, ref, watch } from 'vue'
import {
  AGENDA_ESTADOS,
  AGENDA_PRIORIDADES,
  AGENDA_ETIQUETAS,
  RECORDATORIO_OPCIONES,
  RECURRENCIA_OPCIONES
} from './agendaConstants'

const props = defineProps({
  open: { type: Boolean, default: false },
  tarea: { type: Object, default: null },
  defaultDate: { type: String, default: '' },
  defaultTime: { type: String, default: '' }
})

const emit = defineEmits(['close', 'save'])

const nuevoChecklistNombre = ref('')
const nuevosItems = reactive({})

const form = reactive({
  id: '',
  titulo: '',
  descripcion: '',
  fecha: '',
  hora: '',
  estado: 'pendiente',
  prioridad: 'media',
  etiqueta: 'general',
  recurrencia: 'ninguna',
  recurrenciaFin: '',
  checklists: [],
  recordatorioMinutos: null
})

watch(
  () => [props.open, props.tarea, props.defaultDate, props.defaultTime],
  () => {
    if (!props.open) return
    nuevoChecklistNombre.value = ''
    if (props.tarea) {
      form.id = props.tarea.id || ''
      form.titulo = props.tarea.titulo || ''
      form.descripcion = props.tarea.descripcion || ''
      form.fecha = props.tarea.fecha || ''
      form.hora = props.tarea.hora || ''
      form.estado = props.tarea.estado || 'pendiente'
      form.prioridad = props.tarea.prioridad || 'media'
      form.etiqueta = props.tarea.etiqueta || 'general'
      form.recurrencia = props.tarea.recurrencia || 'ninguna'
      form.recurrenciaFin = props.tarea.recurrenciaFin || ''
      form.checklists = JSON.parse(JSON.stringify(props.tarea.checklists || []))
      form.recordatorioMinutos = props.tarea.recordatorioMinutos ?? null
    } else {
      form.id = ''
      form.titulo = ''
      form.descripcion = ''
      form.fecha = props.defaultDate || ''
      form.hora = form.fecha ? (props.defaultTime || '09:00') : ''
      form.estado = 'pendiente'
      form.prioridad = 'media'
      form.etiqueta = 'general'
      form.recurrencia = 'ninguna'
      form.recurrenciaFin = ''
      form.checklists = []
      form.recordatorioMinutos = form.fecha ? 15 : null
    }
  },
  { immediate: true }
)

const quitarFecha = () => {
  form.fecha = ''
  form.hora = ''
  form.recurrencia = 'ninguna'
  form.recurrenciaFin = ''
  form.recordatorioMinutos = null
}

const agregarChecklist = () => {
  const titulo = nuevoChecklistNombre.value.trim() || `Checklist ${form.checklists.length + 1}`
  form.checklists.push({
    id: `chk_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    titulo,
    items: []
  })
  nuevoChecklistNombre.value = ''
}

const agregarItem = (chk) => {
  const txt = (nuevosItems[chk.id] || '').trim()
  if (!txt) return
  chk.items.push({
    id: `it_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    texto: txt,
    hecho: false
  })
  nuevosItems[chk.id] = ''
}

const submit = () => {
  if (!form.titulo.trim()) return
  emit('save', JSON.parse(JSON.stringify(form)))
}
</script>

<template>
  <div
    v-if="open"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4 pt-safe-4 pb-safe-4"
    @click.self="$emit('close')"
  >
    <div class="w-full max-w-xl bg-white rounded-3xl border border-brand-border shadow-2xl overflow-hidden max-h-full flex flex-col">
      <div class="px-5 py-4 border-b border-brand-border bg-brand-surface flex items-center justify-between shrink-0">
        <h3 class="text-base font-extrabold text-brand-ink">
          {{ form.id ? 'Editar tarea / evento' : 'Nueva tarea, evento o recordatorio' }}
        </h3>
        <button
          type="button"
          @click="$emit('close')"
          class="w-8 h-8 rounded-xl hover:bg-brand-surface-alt flex items-center justify-center text-gray-500 cursor-pointer"
        >
          <i class="bi bi-x-lg"></i>
        </button>
      </div>

      <form @submit.prevent="submit" class="p-5 space-y-4 overflow-y-auto flex-1 min-h-0">
        <div>
          <label class="block text-xs font-bold text-gray-600 mb-1">Título *</label>
          <input
            v-model="form.titulo"
            type="text"
            required
            placeholder="Revisar inventario cada lunes, enviar pedido..."
            class="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
          />
        </div>

        <div>
          <label class="block text-xs font-bold text-gray-600 mb-1">Notas / Detalle</label>
          <textarea
            v-model="form.descripcion"
            rows="2"
            placeholder="Detalles de entrega, proveedor o instrucciones..."
            class="w-full px-3.5 py-2 rounded-xl border border-brand-border text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
          ></textarea>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <div class="flex items-center justify-between mb-1">
              <label class="text-xs font-bold text-gray-600">Fecha en calendario</label>
              <button
                v-if="form.fecha"
                type="button"
                @click="quitarFecha"
                class="text-[11px] font-bold text-amber-700 hover:underline cursor-pointer"
              >
                Quitar fecha
              </button>
            </div>
            <input
              v-model="form.fecha"
              type="date"
              class="w-full px-3 py-2 rounded-xl border border-brand-border text-sm"
            />
          </div>

          <div>
            <label class="block text-xs font-bold text-gray-600 mb-1">Hora</label>
            <input
              v-model="form.hora"
              type="time"
              :disabled="!form.fecha"
              class="w-full px-3 py-2 rounded-xl border border-brand-border text-sm disabled:opacity-50"
            />
          </div>
        </div>

        <!-- Recurrencia (Google Calendar) -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-bold text-gray-600 mb-1">Repetición / Recurrencia</label>
            <select
              v-model="form.recurrencia"
              :disabled="!form.fecha"
              class="w-full px-3 py-2 rounded-xl border border-brand-border text-xs font-bold disabled:opacity-50"
            >
              <option v-for="rec in RECURRENCIA_OPCIONES" :key="rec.value" :value="rec.value">
                {{ rec.label }}
              </option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-gray-600 mb-1">Repetir hasta (opcional)</label>
            <input
              v-model="form.recurrenciaFin"
              type="date"
              :disabled="!form.fecha || form.recurrencia === 'ninguna'"
              class="w-full px-3 py-2 rounded-xl border border-brand-border text-xs disabled:opacity-50"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label class="block text-xs font-bold text-gray-600 mb-1">Estado</label>
            <select
              v-model="form.estado"
              class="w-full px-3 py-2 rounded-xl border border-brand-border text-xs font-bold"
            >
              <option v-for="est in AGENDA_ESTADOS" :key="est.id" :value="est.id">
                {{ est.label }}
              </option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-bold text-gray-600 mb-1">Prioridad</label>
            <select
              v-model="form.prioridad"
              class="w-full px-3 py-2 rounded-xl border border-brand-border text-xs font-bold"
            >
              <option v-for="pri in AGENDA_PRIORIDADES" :key="pri.id" :value="pri.id">
                {{ pri.label }}
              </option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-bold text-gray-600 mb-1">Etiqueta</label>
            <select
              v-model="form.etiqueta"
              class="w-full px-3 py-2 rounded-xl border border-brand-border text-xs font-bold"
            >
              <option v-for="et in AGENDA_ETIQUETAS" :key="et.id" :value="et.id">
                {{ et.label }}
              </option>
            </select>
          </div>
        </div>

        <div>
          <label class="block text-xs font-bold text-gray-600 mb-1">Recordatorio push / local</label>
          <select
            v-model="form.recordatorioMinutos"
            :disabled="!form.fecha"
            class="w-full px-3 py-2 rounded-xl border border-brand-border text-xs font-bold disabled:opacity-50"
          >
            <option
              v-for="opt in RECORDATORIO_OPCIONES"
              :key="String(opt.value)"
              :value="opt.value"
            >
              {{ opt.label }}
            </option>
          </select>
        </div>

        <!-- Checklists múltiples estilo Trello -->
        <div class="p-3.5 rounded-2xl bg-brand-surface border border-brand-border space-y-3">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-extrabold text-brand-ink">Checklists de la tarjeta</span>
            <div class="flex gap-1.5">
              <input
                v-model="nuevoChecklistNombre"
                type="text"
                placeholder="Nombre checklist..."
                class="px-2.5 py-1 rounded-lg border border-brand-border bg-white text-xs w-36"
              />
              <button
                type="button"
                @click="agregarChecklist"
                class="px-2.5 py-1 rounded-lg bg-brand-primary text-white text-xs font-bold cursor-pointer"
              >
                + Lista
              </button>
            </div>
          </div>

          <div
            v-for="(chk, cIdx) in form.checklists"
            :key="chk.id"
            class="p-3 rounded-xl bg-white border border-brand-border space-y-2"
          >
            <div class="flex items-center justify-between">
              <span class="text-xs font-extrabold text-brand-primary">{{ chk.titulo }}</span>
              <button
                type="button"
                @click="form.checklists.splice(cIdx, 1)"
                class="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
              >
                Quitar lista
              </button>
            </div>

            <div v-for="(it, iIdx) in chk.items" :key="it.id" class="flex items-center justify-between gap-2 text-xs">
              <label class="flex items-center gap-2 cursor-pointer flex-1">
                <input v-model="it.hecho" type="checkbox" class="accent-brand-primary" />
                <span :class="it.hecho ? 'line-through text-gray-400' : ''">{{ it.texto }}</span>
              </label>
              <button
                type="button"
                @click="chk.items.splice(iIdx, 1)"
                class="text-gray-400 hover:text-rose-600 cursor-pointer"
              >
                <i class="bi bi-x"></i>
              </button>
            </div>

            <div class="flex gap-1.5">
              <input
                v-model="nuevosItems[chk.id]"
                type="text"
                placeholder="Agregar paso..."
                @keydown.enter.prevent="agregarItem(chk)"
                class="flex-1 px-2.5 py-1 rounded-lg border border-brand-border text-xs"
              />
              <button
                type="button"
                @click="agregarItem(chk)"
                class="px-2.5 py-1 rounded-lg bg-brand-surface-alt text-xs font-bold cursor-pointer"
              >
                Añadir
              </button>
            </div>
          </div>
        </div>

        <div class="flex items-center justify-end gap-2 pt-3 border-t border-brand-border">
          <button
            type="button"
            @click="$emit('close')"
            class="px-4 py-2 rounded-xl border border-brand-border text-xs font-bold text-gray-600 hover:bg-brand-surface-alt cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            class="px-5 py-2 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold cursor-pointer"
          >
            {{ form.id ? 'Guardar cambios' : 'Crear tarea' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
