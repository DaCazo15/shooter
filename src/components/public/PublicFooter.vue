<script setup>
import { useCmdStore } from '../../stores/cmdStore'

const cmdStore = useCmdStore()

const emit = defineEmits(['abrir-legal'])
</script>

<template>
  <footer class="bg-store-ink text-white/80 pt-12 pb-8 border-t border-store-ink-soft text-xs">
    <div class="max-w-6xl mx-auto px-4 sm:px-6">
      <div class="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-store-ink-soft">
        <!-- Col 1: Bio / Marca -->
        <div class="space-y-3">
          <h3 class="font-serif-title text-base font-bold text-store-bg">
            {{ cmdStore.footerConfig.nombreMarca || cmdStore.tituloSitio }}
          </h3>
          <p class="text-xs text-gray-400 leading-relaxed max-w-sm">
            {{ cmdStore.footerConfig.descripcion }}
          </p>
          <div v-if="cmdStore.footerConfig.mostrarRedes" class="flex items-center gap-3 pt-2">
            <a
              v-if="cmdStore.footerConfig.instagram"
              :href="cmdStore.footerConfig.instagram"
              target="_blank"
              class="w-8 h-8 rounded-full bg-store-ink-soft hover:bg-store-primary text-white flex items-center justify-center transition"
              title="Instagram"
            >
              <i class="bi bi-instagram"></i>
            </a>
            <a
              v-if="cmdStore.footerConfig.whatsapp"
              :href="cmdStore.footerConfig.whatsapp"
              target="_blank"
              class="w-8 h-8 rounded-full bg-store-ink-soft hover:bg-emerald-600 text-white flex items-center justify-center transition"
              title="WhatsApp"
            >
              <i class="bi bi-whatsapp"></i>
            </a>
          </div>
        </div>

        <!-- Col 2: Horarios y Contacto -->
        <div class="space-y-2">
          <h4 class="font-bold text-xs uppercase tracking-wider text-store-primary-light">Atención y Contacto</h4>
          <p class="text-xs text-gray-300">
            <i class="bi bi-clock mr-1 text-store-primary-light"></i> {{ cmdStore.footerConfig.horario || 'Lunes a Sábado: 9:00 AM - 6:00 PM' }}
          </p>
          <p class="text-xs text-gray-300">
            <i class="bi bi-envelope mr-1 text-store-primary-light"></i> {{ cmdStore.footerConfig.email || 'contacto@wanter.com' }}
          </p>
        </div>

        <!-- Col 3: Enlaces Legales -->
        <div class="space-y-2">
          <h4 class="font-bold text-xs uppercase tracking-wider text-store-primary-light">Información Legal</h4>
          <ul class="space-y-1.5">
            <li v-if="cmdStore.footerConfig.mostrarTerminos">
              <button @click="emit('abrir-legal', 'terminos')" class="hover:text-store-primary-light transition text-left">
                Términos y Condiciones de Compra
              </button>
            </li>
            <li v-if="cmdStore.footerConfig.mostrarPoliticaDevolucion">
              <button @click="emit('abrir-legal', 'devoluciones')" class="hover:text-store-primary-light transition text-left">
                Políticas de Cambio y Garantías
              </button>
            </li>
          </ul>
        </div>
      </div>

      <!-- Copyright y Badge Wanter -->
      <div class="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-gray-400">
        <p>{{ cmdStore.footerConfig.textoCopyright }}</p>
        <div v-if="cmdStore.footerConfig.badgeWanter" class="flex items-center gap-1.5 text-gray-400">
          <span>Tienda impulsada por</span>
          <router-link to="/login" class="text-store-primary-light font-bold hover:underline flex items-center gap-1">
            <i class="bi bi-bag-heart-fill"></i>
            <span>Wanter</span>
          </router-link>
        </div>
      </div>
    </div>
  </footer>
</template>
