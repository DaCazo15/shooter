<script setup>
import { reactive, watch } from 'vue'
import {
  AGENDA_ESTADOS,
  AGENDA_PRIORIDADES,
  AGENDA_ETIQUETAS,
  RECORDATORIO_OPCIONES
} from './agendaConstants'

const props = defineProps({
  open: { type: Boolean, default: false },
  tarea: { type: Object, default: null },
  defaultDate: { type: String, default: '' }
})

const emit = defineEmits(['close', 'save'])

const form = reactive({
  id: '',
  titulo: '',
  descripcion: '',
  fecha: '',
  hora: '',
  estado: 'pendiente',
  prioridad: 'media',
  etiqueta: 'general',
  recordatorioMinutos: null
})

watch(
  () => [props.open, props.tarea, props.defaultDate],
  () => {
    if (!props.open) return
    if (props.tarea) {
      form.id = props.tarea.id || ''
      form.titulo = props.tarea.titulo || ''
      form.descripcion = props.tarea.descripcion || ''
      form.fecha = props.tarea.fecha || ''
      form.hora = props.tarea.hora || ''
      form.estado = props.tarea.estado || 'pendiente'
      form.prioridad = props.tarea.prioridad || 'media'
      form.etiqueta = props.tarea.etiqueta || 'general'
      form.recordatorioMinutos = props.tarea.recordatorioMinutos ?? null
    } else {
      form.id = ''
      form.titulo = ''
      form.descripcion = ''
      form.fecha = props.defaultDate || ''
      form.hora = form.fecha ? '09:00' : ''
      form.estado = 'pendiente'
      form.prioridad = 'media'
      form.etiqueta = 'general'
      form.recordatorioMinutos = form.fecha ? 15 : null
    }
  },
  { immediate: true }
)

const quitarFecha = () => {
  form.fecha = ''
  form.hora = ''
  form.recordatorioMinutos = null
}

const submit = () => {
  if (!form.titulo.trim()) return
  emit('save', { ...form })
}
</script>

<template>
  <div
    v-if="open"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4"
    @click.self="$emit('close')"
  >
    <div class="w-full max-w-lg bg-white rounded-3xl border border-brand-border shadow-2xl overflow-hidden">
      <div class="px-5 py-4 border-b border-brand-border bg-brand-surface flex items-center justify-between">
        <h3 class="text-base font-extrabold text-brand-ink">
          {{ form.id ? 'Editar tarea / recordatorio' : 'Nueva tarea o recordatorio' }}
        </h3>
        <button
          type="button"
          @click="$emit('close')"
          class="w-8 h-8 rounded-xl hover:bg-brand-surface-alt flex items-center justify-center text-gray-500 cursor-pointer"
        >
          <i class="bi bi-x-lg"></i>
        </button>
      </div>

      <form @submit.prevent="submit" class="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
        <div>
          <label class="block text-xs font-bold text-gray-600 mb-1">Título *</label>
          <input
            v-model="form.titulo"
            type="text"
            required
            placeholder="Ej: Enviar pedido de Ana, comprar empaques..."
            class="w-full px-3.5 py-2.5 rounded-xl border border-brand-border text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
          />
        </div>

        <div>
          <label class="block text-xs font-bold text-gray-600 mb-1">Notas / Detalle</label>
          <textarea
            v-model="form.descripcion"
            rows="2"
            placeholder="Checklist, detalles de entrega o proveedor..."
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
          <label class="block text-xs font-bold text-gray-600 mb-1">
            Recordatorio push / local
          </label>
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
          <p v-if="!form.fecha" class="text-[11px] text-gray-400 mt-1">
            Asigna una fecha para programar un recordatorio automático.
          </p>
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
