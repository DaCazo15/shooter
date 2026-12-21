<script setup>
import { ref, onMounted, watch } from 'vue'
import { useAuthStore } from '../../stores/authStore'
import { useCmdStore } from '../../stores/cmdStore'
import { useToast } from '../../composables/useToast'
import ProfileHeader from '../../components/profile/ProfileHeader.vue'
import ProfileIdentityCard from '../../components/profile/ProfileIdentityCard.vue'
import ProfileContactCard from '../../components/profile/ProfileContactCard.vue'

const authStore = useAuthStore()
const cmdStore = useCmdStore()
const toast = useToast()

const crearFormData = (user = {}) => ({
  displayName: user.displayName || '',
  businessName: user.businessName || '',
  bio: user.bio || '',
  email: user.email || '',
  phone: user.phone || '',
  documentType: ['V', 'J', 'E'].includes(user.documentType) ? user.documentType : 'V',
  documentNumber: user.documentNumber || '',
  businessNiche: user.businessNiche || '',
  whatsapp: user.whatsapp || '',
  instagram: user.instagram || '',
  currency: user.currency || 'USD',
  currencySymbol: user.currencySymbol || '$',
  avatarUrl: user.avatarUrl || ''
})

const formData = ref(crearFormData(authStore.user))
const guardando = ref(false)
const guardadoExitoso = ref(false)

const sincronizarDatos = () => {
  if (authStore.user) {
    formData.value = crearFormData(authStore.user)
  }
}

onMounted(sincronizarDatos)
watch(() => authStore.user, sincronizarDatos, { deep: true })

const handleGuardar = async () => {
  guardando.value = true
  try {
    await authStore.updateProfile(formData.value)
    await cmdStore.sincronizarDesdeEmpresa(authStore.user?.businessName, authStore.user?.uid)
    guardadoExitoso.value = true
    setTimeout(() => {
      guardadoExitoso.value = false
    }, 3500)
  } catch (e) {
    toast.error(e?.message || 'No se pudo guardar el perfil')
    console.error('Error guardando perfil:', e)
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <div class="max-w-4xl mx-auto space-y-6">
    <ProfileHeader :guardado-exitoso="guardadoExitoso" />

    <form @submit.prevent="handleGuardar" class="space-y-6">
      <ProfileIdentityCard v-model="formData" />
      <ProfileContactCard v-model="formData" />

      <div class="flex items-center justify-end gap-3">
        <span v-if="guardadoExitoso" class="text-xs font-bold text-emerald-600 flex items-center gap-1.5 animate-in fade-in">
          <i class="bi bi-check-circle-fill"></i> ¡Cambios guardados con éxito!
        </span>

        <button
          type="submit"
          :disabled="guardando"
          class="px-8 py-3 bg-brand-primary hover:bg-brand-primary-hover text-white font-bold text-xs rounded-xl shadow-md hover:shadow-lg transition flex items-center gap-2 disabled:opacity-50 cursor-pointer"
        >
          <i v-if="guardando" class="bi bi-arrow-repeat animate-spin"></i>
          <i v-else-if="guardadoExitoso" class="bi bi-check-lg text-sm"></i>
          <i v-else class="bi bi-floppy-fill"></i>
          <span>{{ guardando ? 'Guardando...' : guardadoExitoso ? '¡Guardado!' : 'Guardar Cambios' }}</span>
        </button>
      </div>
    </form>
  </div>
</template>
