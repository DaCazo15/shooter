<script setup>
import { DEFAULT_AVATAR_URL } from '../../utils/constants'
import { useStorage } from '../../composables/useStorage'
import { useToast } from '../../composables/useToast'
import { useAuthStore } from '../../stores/authStore'
import { useBusinessNameCheck } from '../../composables/useBusinessNameCheck'
import BusinessNameAvailability from '../ui/BusinessNameAvailability.vue'
import { DOCUMENT_TYPES, NICHE_OPTIONS } from '../../data/niches'
import { buildPublicStoreLinks, sanitizeBusinessName } from '../../utils/subdomain'

const props = defineProps({
  modelValue: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['update:modelValue'])
const { subiendo, subirImagen } = useStorage()
const toast = useToast()
const authStore = useAuthStore()

const {
  checking: checkingBrand,
  available: brandAvailable,
  reason: brandReason,
  suggestions: brandSuggestions,
  verificarAhora: verificarMarcaAhora,
  programarVerificacion: programarVerificacionMarca
} = useBusinessNameCheck({ getExcludeUid: () => authStore.user?.uid || null })

const updateField = (field, value) => {
  const nextVal = field === 'businessName' ? sanitizeBusinessName(value) : value
  emit('update:modelValue', { ...props.modelValue, [field]: nextVal })
  if (field === 'businessName') {
    programarVerificacionMarca(nextVal)
  }
}

const elegirSugerenciaMarca = (alt) => {
  const clean = sanitizeBusinessName(alt)
  emit('update:modelValue', { ...props.modelValue, businessName: clean })
  verificarMarcaAhora(clean)
}

const handleSubirAvatar = async (event) => {
  const file = event.target?.files?.[0]
  if (!file) return
  try {
    const url = await subirImagen(file, 'avatares')
    if (url) {
      updateField('avatarUrl', url)
      toast.success('Logo actualizado')
    }
  } catch (err) {
    toast.error(err?.message || 'No se pudo subir el logo')
  }
}
</script>

<template>
  <div class="bg-white p-6 rounded-2xl border border-brand-border shadow-xs space-y-6">
    <div class="flex items-center gap-2 border-b border-brand-surface pb-3 text-brand-primary">
      <i class="bi bi-building-gear text-lg"></i>
      <h2 class="text-base font-bold text-brand-ink">Identidad del Negocio</h2>
    </div>

    <div class="flex flex-col sm:flex-row items-center gap-6">
      <div class="relative group">
        <img
          :src="modelValue.avatarUrl || DEFAULT_AVATAR_URL"
          alt="Logo / Foto de Perfil"
          class="w-24 h-24 rounded-2xl object-cover border-2 border-brand-primary shadow-md"
        />
      </div>
      <div class="flex-1 space-y-3 w-full">
        <div class="flex items-center justify-between">
          <label class="block text-xs font-bold uppercase tracking-wider text-gray-700">Logo o Avatar</label>
          <label class="text-[11px] font-bold text-brand-primary hover:underline cursor-pointer flex items-center gap-1">
            <i :class="subiendo ? 'bi bi-arrow-repeat animate-spin' : 'bi bi-cloud-arrow-up'"></i>
            <span>{{ subiendo ? 'Subiendo...' : 'Subir imagen' }}</span>
            <input
              type="file"
              accept="image/*"
              class="hidden"
              :disabled="subiendo"
              @change="handleSubirAvatar"
            />
          </label>
        </div>
        <input
          :value="modelValue.avatarUrl"
          @input="updateField('avatarUrl', $event.target.value)"
          type="text"
          placeholder="https://ejemplo.com/mi-logo.jpg"
          class="w-full px-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none"
        />
        <p class="text-[11px] text-gray-400">Recomendamos una imagen cuadrada en alta resolución (formato JPG o PNG).</p>
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
      <div>
        <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Nombre Comercial de la Marca</label>
        <input
          :value="modelValue.businessName"
          @input="updateField('businessName', $event.target.value)"
          type="text"
          required
          placeholder="Wanter Atelier"
          class="w-full px-3.5 py-2.5 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-medium"
        />
        <p class="text-[10px] text-gray-400 mt-1">
          Solo letras, números y espacios · <span class="font-semibold text-brand-primary">{{ buildPublicStoreLinks(modelValue.businessName).webHost }}</span>
        </p>
        <BusinessNameAvailability
          :checking="checkingBrand"
          :available="brandAvailable"
          :reason="brandReason"
          :suggestions="brandSuggestions"
          @select="elegirSugerenciaMarca"
        />
      </div>

      <div>
        <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Nombre de la Administradora</label>
        <input
          :value="modelValue.displayName"
          @input="updateField('displayName', $event.target.value)"
          type="text"
          required
          placeholder="Valeria Wanter"
          class="w-full px-3.5 py-2.5 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-medium"
        />
      </div>

      <div>
        <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Cédula o RIF (Requerido para CMD)</label>
        <div class="flex gap-2">
          <select
            :value="modelValue.documentType || 'V'"
            @change="updateField('documentType', $event.target.value)"
            data-testid="profile-document-type"
            class="px-3 py-2.5 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-bold text-brand-ink cursor-pointer"
          >
            <option v-for="doc in DOCUMENT_TYPES" :key="doc.codigo" :value="doc.codigo">
              {{ doc.codigo }}
            </option>
          </select>
          <input
            :value="modelValue.documentNumber"
            @input="updateField('documentNumber', $event.target.value)"
            data-testid="profile-document-number"
            type="text"
            inputmode="numeric"
            placeholder="Ej. 24567890"
            class="flex-1 px-3.5 py-2.5 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-medium"
          />
        </div>
      </div>

      <div>
        <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Rubro Principal</label>
        <select
          :value="modelValue.businessNiche || ''"
          @change="updateField('businessNiche', $event.target.value)"
          class="w-full px-3.5 py-2.5 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none font-medium cursor-pointer"
        >
          <option value="">Personalizado / General</option>
          <option v-for="niche in NICHE_OPTIONS" :key="niche.id" :value="niche.id">
            {{ niche.titulo }}
          </option>
        </select>
      </div>

      <div class="sm:col-span-2">
        <label class="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Descripción / Eslogan del Negocio</label>
        <textarea
          :value="modelValue.bio"
          @input="updateField('bio', $event.target.value)"
          rows="2"
          placeholder="Breve reseña sobre tus productos o servicios..."
          class="w-full px-3.5 py-2 text-xs bg-brand-surface border border-brand-border rounded-xl focus:ring-2 focus:ring-brand-primary focus:outline-none"
        ></textarea>
      </div>
    </div>
  </div>
</template>
