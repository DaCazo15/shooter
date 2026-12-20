<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useInventario } from '../../../composables/useInventario'
import { useProveedores } from '../../../composables/useProveedores'
import InventarioStockView from './InventarioStockView.vue'
import InventarioStockModal from './InventarioStockModal.vue'
import InventarioProveedoresView from './InventarioProveedoresView.vue'
import InventarioModal from './InventarioModal.vue'

// Pestaña activa ('inventario' | 'proveedores')
const pestañaActiva = ref('inventario')

// Composable de Inventario / Materiales
const {
  materiales,
  cargando: cargandoInventario,
  modalAbierto: modalInventarioAbierto,
  materialEditar,
  obtenerMateriales,
  abrirModalCrear: abrirModalCrearMaterial,
  abrirModalEditar: abrirModalEditarMaterial,
  cerrarModal: cerrarModalMaterial,
  guardarMaterial,
  eliminarMaterial
} = useInventario()

// Composable de Proveedores
const {
  proveedores,
  cargando: cargandoProveedores,
  modalAbierto: modalProveedorAbierto,
  proveedorEditar,
  obtenerProveedores,
  abrirModalCrear: abrirModalCrearProveedor,
  abrirModalEditar: abrirModalEditarProveedor,
  cerrarModal: cerrarModalProveedor,
  guardarProveedor,
  eliminarProveedor,
  generarLinkWhatsApp
} = useProveedores()

let desuscribirInventario = null
let desuscribirProveedores = null

const handleGuardarMaterial = async (datos) => {
  try {
    await guardarMaterial(datos)
  } catch (err) {
    alert('No se pudo guardar el material en el servidor: ' + (err.message || 'Error de conexión'))
  }
}

const handleEliminarMaterial = async (id) => {
  try {
    await eliminarMaterial(id)
  } catch (err) {
    alert('No se pudo eliminar el material del servidor: ' + (err.message || 'Error de conexión'))
  }
}

const handleGuardarProveedor = async (datos) => {
  try {
    await guardarProveedor(datos)
  } catch (err) {
    alert('No se pudo guardar el proveedor en el servidor: ' + (err.message || 'Error de conexión'))
  }
}

const handleEliminarProveedor = async (id) => {
  try {
    await eliminarProveedor(id)
  } catch (err) {
    alert('No se pudo eliminar el proveedor del servidor: ' + (err.message || 'Error de conexión'))
  }
}

onMounted(() => {
  desuscribirInventario = obtenerMateriales()
  desuscribirProveedores = obtenerProveedores()
})

onUnmounted(() => {
  if (desuscribirInventario) desuscribirInventario()
  if (desuscribirProveedores) desuscribirProveedores()
})
</script>

<template>
  <div class="space-y-4">
    <!-- Cabecera dinámica según pestaña + CTA principal -->
    <div class="flex items-center justify-between gap-3">
      <h1 class="text-xl sm:text-2xl font-extrabold text-brand-ink flex items-center gap-2">
        <span class="w-9 h-9 rounded-xl bg-brand-surface-alt text-brand-primary flex items-center justify-center text-base shrink-0" aria-hidden="true">
          <i class="bi" :class="pestañaActiva === 'inventario' ? 'bi-box-seam' : 'bi-truck'"></i>
        </span>
        <span>{{ pestañaActiva === 'inventario' ? 'Inventario' : 'Proveedores' }}</span>
      </h1>

      <button
        type="button"
        @click="pestañaActiva === 'inventario' ? abrirModalCrearMaterial() : abrirModalCrearProveedor()"
        class="px-4 py-2.5 bg-brand-primary hover:bg-brand-primary-hover text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5 shrink-0 cursor-pointer"
      >
        <i class="bi bi-plus-lg"></i>
        <span>{{ pestañaActiva === 'inventario' ? 'Insumo' : 'Proveedor' }}</span>
      </button>
    </div>

    <!-- Selector compacto de sub-sección -->
    <div class="grid grid-cols-2 gap-1 p-1 bg-white border border-brand-border rounded-2xl">
      <button
        type="button"
        @click="pestañaActiva = 'inventario'"
        class="py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
        :class="pestañaActiva === 'inventario'
          ? 'bg-brand-primary text-white shadow-xs'
          : 'text-gray-500 hover:text-brand-ink'"
      >
        <i class="bi bi-box-seam"></i>
        <span>Inventario</span>
      </button>

      <button
        type="button"
        @click="pestañaActiva = 'proveedores'"
        class="py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
        :class="pestañaActiva === 'proveedores'
          ? 'bg-brand-primary text-white shadow-xs'
          : 'text-gray-500 hover:text-brand-ink'"
      >
        <i class="bi bi-truck"></i>
        <span>Proveedores</span>
      </button>
    </div>

    <!-- Vista de Stock / Materiales -->
    <InventarioStockView
      v-if="pestañaActiva === 'inventario'"
      :materiales="materiales"
      :cargando="cargandoInventario"
      @crear="abrirModalCrearMaterial"
      @editar="abrirModalEditarMaterial"
      @eliminar="handleEliminarMaterial"
    />

    <!-- Vista de Proveedores -->
    <InventarioProveedoresView
      v-else-if="pestañaActiva === 'proveedores'"
      :proveedores="proveedores"
      :cargando="cargandoProveedores"
      :generar-link-whats-app="generarLinkWhatsApp"
      @crear="abrirModalCrearProveedor"
      @editar="abrirModalEditarProveedor"
      @eliminar="handleEliminarProveedor"
    />

    <!-- Modales -->
    <InventarioStockModal
      :mostrar="modalInventarioAbierto"
      :material="materialEditar"
      :proveedores="proveedores"
      :cargando="cargandoInventario"
      @cerrar="cerrarModalMaterial"
      @guardar="handleGuardarMaterial"
    />

    <InventarioModal
      :mostrar="modalProveedorAbierto"
      :proveedor="proveedorEditar"
      :cargando="cargandoProveedores"
      @cerrar="cerrarModalProveedor"
      @guardar="handleGuardarProveedor"
    />
  </div>
</template>
