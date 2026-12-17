<script setup>
defineProps({
  mostrar: { type: Boolean, default: false }
})

const emit = defineEmits(['cerrar'])
</script>

<template>
  <div
    v-if="mostrar"
    class="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 z-50 transition-all duration-200"
    @click.self="emit('cerrar')"
  >
    <div class="bg-white max-w-2xl w-full rounded-t-3xl sm:rounded-3xl shadow-2xl border border-brand-border flex flex-col max-h-[92dvh] sm:max-h-[88vh] overflow-hidden animate-in fade-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200">
      
      <!-- Mobile Drag Handle Indicator -->
      <div class="sm:hidden w-full flex justify-center pt-2 pb-1 bg-white">
        <div class="w-12 h-1.5 bg-gray-300 rounded-full"></div>
      </div>

      <!-- Modal Header (Fijo arriba) -->
      <div class="flex justify-between items-center px-4 py-3.5 sm:px-6 sm:py-4 border-b border-brand-surface shrink-0 bg-white">
        <div class="flex items-center gap-2.5 sm:gap-3 text-brand-primary">
          <div class="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-brand-surface-alt flex items-center justify-center text-lg sm:text-xl shrink-0">
            <i class="bi bi-lightbulb-fill"></i>
          </div>
          <div>
            <h2 class="text-sm sm:text-base md:text-lg font-bold text-brand-ink leading-tight">
              ¿Qué tipo de compra elegir?
            </h2>
            <p class="text-[11px] sm:text-xs text-gray-500">Ejemplos prácticos para tus materiales</p>
          </div>
        </div>

        <button
          type="button"
          @click="emit('cerrar')"
          class="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-gray-700 transition flex items-center justify-center shrink-0 active:scale-95"
          title="Cerrar ventana"
        >
          <i class="bi bi-x-lg text-sm sm:text-base"></i>
        </button>
      </div>

      <!-- Contenido Scrollable con scroll suave en móviles -->
      <div class="p-4 sm:p-6 space-y-3.5 sm:space-y-4 text-xs overflow-y-auto overscroll-contain flex-1">
        
        <!-- 1. POR PAQUETE / ROLLO / GRANEL -->
        <div class="p-3.5 sm:p-4 rounded-2xl bg-purple-50/60 border border-purple-200/80 space-y-2">
          <div class="flex items-center gap-2 text-purple-900 font-bold text-xs sm:text-sm">
            <span class="w-5 h-5 rounded-md bg-purple-200 text-purple-800 text-[11px] font-black flex items-center justify-center shrink-0">1</span>
            <span>📦 Por Paquete / Granel / Rollo</span>
          </div>
          <p class="text-gray-700 leading-relaxed text-[11px] sm:text-xs">
            <strong>¿Qué es?</strong> Compras en rollo, bolsa, caja, kilo o paquete y para cada producto <strong>usas solo una fracción</strong>.
          </p>
          <div class="bg-white p-2.5 sm:p-3 rounded-xl border border-purple-100 space-y-1 text-gray-600 text-[11px] sm:text-xs">
            <p class="font-bold text-purple-950">💡 Ejemplos comunes:</p>
            <ul class="list-disc list-inside space-y-0.5">
              <li><strong>Rosas Eternas:</strong> Rollo de cinta ($7.50, trae 20m, usas 9m).</li>
              <li><strong>Repostería:</strong> Harina ($1.50, trae 1000g, usas 250g).</li>
              <li><strong>Bisutería:</strong> Bolsa de perlas ($4.00, trae 100 unidades, usas 22).</li>
              <li><strong>Floristería:</strong> Paquete de 100 palillos ($1.00, usas 6).</li>
            </ul>
          </div>
        </div>

        <!-- 2. GASTO FIJO PARA TODO EL LOTE -->
        <div class="p-3.5 sm:p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-2">
          <div class="flex items-center gap-2 text-amber-900 font-bold text-xs sm:text-sm">
            <span class="w-5 h-5 rounded-md bg-amber-200 text-amber-800 text-[11px] font-black flex items-center justify-center shrink-0">2</span>
            <span>🎯 Gasto Fijo para todo el Lote</span>
          </div>
          <p class="text-gray-700 leading-relaxed text-[11px] sm:text-xs">
            <strong>¿Qué es?</strong> Un insumo que compraste completo para hacer todo el lote. <strong>El sistema lo divide automáticamente</strong> entre la cantidad de productos.
          </p>
          <div class="bg-white p-2.5 sm:p-3 rounded-xl border border-amber-100 space-y-1 text-gray-600 text-[11px] sm:text-xs">
            <p class="font-bold text-amber-950">💡 Ejemplos comunes:</p>
            <ul class="list-disc list-inside space-y-0.5">
              <li><strong>Lámina de anime / Foami:</strong> Costó $4.00 para los 12 arreglos ($0.33 c/u).</li>
              <li><strong>Papelería / Stickers:</strong> Hoja de etiquetas impresas por $2.00.</li>
              <li><strong>Pliego de cartulina:</strong> Costó $2.00 para todo el pedido.</li>
            </ul>
          </div>
        </div>

        <!-- 3. COSTO DIRECTO POR 1 ARREGLO / PIEZA -->
        <div class="p-3.5 sm:p-4 rounded-2xl bg-blue-50/60 border border-blue-200/80 space-y-2">
          <div class="flex items-center gap-2 text-blue-900 font-bold text-xs sm:text-sm">
            <span class="w-5 h-5 rounded-md bg-blue-200 text-blue-800 text-[11px] font-black flex items-center justify-center shrink-0">3</span>
            <span>🏷️ Costo Directo por 1 Arreglo / Pieza</span>
          </div>
          <p class="text-gray-700 leading-relaxed text-[11px] sm:text-xs">
            <strong>¿Qué es?</strong> Un accesorio o empaque individual que compras por unidad y se usa en una sola pieza.
          </p>
          <div class="bg-white p-2.5 sm:p-3 rounded-xl border border-blue-100 space-y-1 text-gray-600 text-[11px] sm:text-xs">
            <p class="font-bold text-blue-950">💡 Ejemplos comunes:</p>
            <ul class="list-disc list-inside space-y-0.5">
              <li><strong>Bisutería:</strong> 1 Dije de acero inoxidable ($1.20) o 1 broche.</li>
              <li><strong>Repostería:</strong> 1 Domo plástico + base de torta ($1.50).</li>
              <li><strong>Regalos:</strong> 1 Caja de madera / empaque de lujo ($2.00).</li>
            </ul>
          </div>
        </div>

        <!-- Resumen Rápido / Comparativa -->
        <div class="p-3 bg-gray-50 rounded-xl border border-gray-200 text-[11px] text-gray-600 flex items-start sm:items-center gap-2">
          <i class="bi bi-info-circle-fill text-brand-primary text-sm sm:text-base shrink-0 mt-0.5 sm:mt-0"></i>
          <span>
            <strong>En resumen:</strong> Usa <em>Por Paquete</em> para fracciones de rollo/kilo, <em>Gasto Fijo</em> para pliegos/láminas enteras, y <em>Costo Directo</em> para accesorios por unidad.
          </span>
        </div>
      </div>

      <!-- Botón de Cierre (Fijo abajo) -->
      <div class="p-4 sm:px-6 sm:py-4 border-t border-brand-surface shrink-0 bg-white flex justify-end">
        <button
          type="button"
          @click="emit('cerrar')"
          class="w-full sm:w-auto px-6 py-2.5 bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold rounded-xl shadow-md transition active:scale-95 text-center"
        >
          ¡Entendido, volver a calcular!
        </button>
      </div>
    </div>
  </div>
</template>
