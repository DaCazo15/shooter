<script setup>
import { useCmdStore } from '../../../stores/cmdStore'

const cmdStore = useCmdStore()
</script>

<template>
  <div class="space-y-3.5">
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div>
        <label class="block text-[11px] font-bold text-gray-700 uppercase mb-1">Nombre de la Marca</label>
        <input
          v-model="cmdStore.footerConfig.nombreMarca"
          type="text"
          class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl"
        />
      </div>

      <div>
        <label class="block text-[11px] font-bold text-gray-700 uppercase mb-1">Horario de Atención</label>
        <input
          v-model="cmdStore.footerConfig.horario"
          type="text"
          placeholder="Lun a Sáb: 9:00 AM - 6:00 PM"
          class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl"
        />
      </div>

      <div class="sm:col-span-2">
        <label class="block text-[11px] font-bold text-gray-700 uppercase mb-1">Presentación / Bio Footer</label>
        <textarea
          v-model="cmdStore.footerConfig.descripcion"
          rows="2"
          class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl"
        ></textarea>
      </div>

      <div>
        <label class="block text-[11px] font-bold text-gray-700 uppercase mb-1">Instagram</label>
        <input
          v-model="cmdStore.footerConfig.instagram"
          type="text"
          placeholder="https://instagram.com/..."
          class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl"
        />
      </div>

      <div>
        <label class="block text-[11px] font-bold text-gray-700 uppercase mb-1">WhatsApp</label>
        <input
          v-model="cmdStore.footerConfig.whatsapp"
          type="text"
          placeholder="https://wa.me/..."
          class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl"
        />
      </div>

      <div class="sm:col-span-2">
        <label class="block text-[11px] font-bold text-gray-700 uppercase mb-1">Copyright</label>
        <input
          v-model="cmdStore.footerConfig.textoCopyright"
          type="text"
          class="w-full px-3 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl font-medium"
        />
      </div>
    </div>

    <div class="pt-2 border-t border-brand-border space-y-2.5">
      <label class="flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer">
        <input type="checkbox" v-model="cmdStore.footerConfig.mostrarTerminos" class="rounded accent-brand-primary" />
        <span>Mostrar Términos y Condiciones</span>
      </label>
      <label class="flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer">
        <input type="checkbox" v-model="cmdStore.footerConfig.mostrarPoliticaDevolucion" class="rounded accent-brand-primary" />
        <span>Mostrar Políticas de Devolución</span>
      </label>
      <p class="text-[11px] text-gray-400">
        La insignia minimalista <strong class="text-brand-ink">wanter</strong> se muestra automáticamente en la esquina inferior derecha.
      </p>
    </div>
  </div>
</template>
