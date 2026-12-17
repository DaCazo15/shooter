<script setup>
import { ref, computed } from 'vue'
import InventarioStockKPIs from './InventarioStockKPIs.vue'
import InventarioStockFilters from './InventarioStockFilters.vue'
import InventarioStockTable from './InventarioStockTable.vue'

const props = defineProps({
  materiales: {
    type: Array,
    default: () => []
  },
  cargando: Boolean
})

const emit = defineEmits(['crear', 'editar', 'eliminar'])

const busqueda = ref('')
const categoriaFiltro = ref('todas')

const categorias = computed(() => {
  const cats = new Set(props.materiales.map(m => m.categoria).filter(Boolean))
  return ['todas', ...Array.from(cats)]
})

const materialesFiltrados = computed(() => {
  return props.materiales.filter(m => {
    const q = busqueda.value.toLowerCase()
    const coincideTexto = !q ||
      (m.nombre && m.nombre.toLowerCase().includes(q)) ||
      (m.proveedor && m.proveedor.toLowerCase().includes(q)) ||
      (m.notas && m.notas.toLowerCase().includes(q))

    const coincideCat = categoriaFiltro.value === 'todas' || m.categoria === categoriaFiltro.value
    return coincideTexto && coincideCat
  })
})

const totalMateriales = computed(() => props.materiales.length)
const totalValorStock = computed(() =>
  props.materiales.reduce((acc, m) => acc + ((Number(m.cantidad) || 0) * (Number(m.costoUnitario) || 0)), 0)
)
const materialesStockBajo = computed(() =>
  props.materiales.filter(m => (Number(m.cantidad) || 0) <= (Number(m.stockMinimo) || 0)).length
)

const hayFiltrosActivos = computed(() => Boolean(busqueda.value) || categoriaFiltro.value !== 'todas')
</script>

<template>
  <div class="space-y-5">
    <InventarioStockKPIs
      :total-materiales="totalMateriales"
      :total-valor-stock="totalValorStock"
      :materiales-stock-bajo="materialesStockBajo"
    />

    <InventarioStockFilters
      v-model:busqueda="busqueda"
      v-model:categoria-filtro="categoriaFiltro"
      :categorias="categorias"
      @crear="emit('crear')"
    />

    <InventarioStockTable
      :materiales="materialesFiltrados"
      :cargando="cargando"
      :hay-filtros-activos="hayFiltrosActivos"
      @crear="emit('crear')"
      @editar="emit('editar', $event)"
      @eliminar="emit('eliminar', $event)"
    />
  </div>
</template>
