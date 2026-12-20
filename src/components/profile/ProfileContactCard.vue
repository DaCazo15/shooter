<script setup>
const props = defineProps({
  modelValue: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['update:modelValue'])

const monedas = [
  { codigo: 'USD', simbolo: '$', nombre: 'Dólares Estadounidenses ($ USD)' },
  { codigo: 'VES', simbolo: 'Bs.', nombre: 'Bolívares (Bs. VES)' },
  { codigo: 'EUR', simbolo: '€', nombre: 'Euros (€ EUR)' },
  { codigo: 'COP', simbolo: '$', nombre: 'Pesos Colombianos ($ COP)' },
  { codigo: 'MXN', simbolo: '$', nombre: 'Pesos Mexicanos ($ MXN)' }
]

const updateField = (field, value) => {
  emit('update:modelValue', { ...props.modelValue, [field]: value })
}

const actualizarMoneda = (e) => {
  const selected = monedas.find(m => m.codigo === e.target.value)
  if (selected) {
    emit('update:modelValue', {
      ...props.modelValue,
      currency: selected.codigo,
      currencySymbol: selected.simbolo
    })
  }
}
</script>

<template>
  <div class="bg-white p-6 rounded-2xl border border-brand-border shadow-xs space-y-6">
    <div class="flex items-center gap-2 border-b border-brand-surface pb-3 text-brand-primary">
      <i class="bi bi-currency-exchange text-lg"></i>
      <h2 class="text-base font-bold text-brand-ink">Canales de Contacto & Moneda Oficial</h2>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">WhatsApp para Ventas Directas</label>
        <div class="relative">
          <span class="absolute inset-y-0 left-0 pl-3 flex items-center text-emerald-600 font-bold">
            <i class="bi bi-whatsapp"></i>
          </span>
          <input
            :value="modelValue.whatsapp"
            @input="updateField('whatsapp', $event.target.value)"
            type="text"
            placeholder="+584121234567"
            class="w-full pl-9 pr-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-medium"
          />
        </div>
        <p class="text-[10px] text-gray-400 mt-1">Se usará en los botones automáticos de compra de tu catálogo.</p>
      </div>

      <div>
        <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Teléfono de Contacto / Llamadas</label>
        <div class="relative">
          <span class="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-600 font-bold">
            <i class="bi bi-telephone-fill"></i>
          </span>
          <input
            :value="modelValue.phone"
            @input="updateField('phone', $event.target.value)"
            data-testid="profile-phone-input"
            type="text"
            placeholder="+584121234567"
            class="w-full pl-9 pr-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-medium"
          />
        </div>
        <p class="text-[10px] text-gray-400 mt-1">Línea de contacto oficial (obligatoria junto a tu cédula V, J o E para activar CMD Builder).</p>
      </div>

      <div>
        <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Instagram (@usuario)</label>
        <div class="relative">
          <span class="absolute inset-y-0 left-0 pl-3 flex items-center text-rose-500 font-bold">
            <i class="bi bi-instagram"></i>
          </span>
          <input
            :value="modelValue.instagram"
            @input="updateField('instagram', $event.target.value)"
            type="text"
            placeholder="@tu_marca"
            class="w-full pl-9 pr-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-medium"
          />
        </div>
      </div>

      <div>
        <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Correo de Notificaciones</label>
        <input
          :value="modelValue.email"
          @input="updateField('email', $event.target.value)"
          type="email"
          placeholder="contacto@wanter.com"
          class="w-full px-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-medium"
        />
      </div>

      <div class="sm:col-span-2">
        <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Moneda Principal del Sistema</label>
        <select
          :value="modelValue.currency"
          @change="actualizarMoneda"
          class="w-full px-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-medium cursor-pointer"
        >
          <option v-for="m in monedas" :key="m.codigo" :value="m.codigo">
            {{ m.nombre }}
          </option>
        </select>
      </div>
    </div>
  </div>
</template>
