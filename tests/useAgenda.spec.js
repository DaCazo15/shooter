import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../src/config/supabase', () => ({
  supabase: null
}))

vi.mock('../src/utils/resolverUid', () => ({
  resolverUid: () => 'demo-user-1'
}))

vi.mock('@capacitor/local-notifications', () => ({
  LocalNotifications: {
    checkPermissions: vi.fn().mockResolvedValue({ display: 'denied' }),
    requestPermissions: vi.fn().mockResolvedValue({ display: 'denied' }),
    schedule: vi.fn().mockResolvedValue(undefined),
    cancel: vi.fn().mockResolvedValue(undefined)
  }
}))

vi.mock('@capacitor/push-notifications', () => ({
  PushNotifications: {
    checkPermissions: vi.fn().mockResolvedValue({ receive: 'denied' }),
    requestPermissions: vi.fn().mockResolvedValue({ receive: 'denied' }),
    register: vi.fn().mockResolvedValue(undefined),
    createChannel: vi.fn().mockResolvedValue(undefined),
    addListener: vi.fn().mockResolvedValue({ remove: vi.fn() })
  }
}))

import { useAgenda, calcularRecordatorioAt, expandirTareasEnRango } from '../src/composables/useAgenda'
import { parsearMinutaLocal } from '../src/services/agendaMinutesAi'

describe('useAgenda', () => {
  beforeEach(() => {
    const agenda = useAgenda()
    agenda.tareas.value = []
  })

  it('calcula recordatorio_at correctamente antes de la fecha/hora', () => {
    const iso = calcularRecordatorioAt('2026-12-20', '10:00', 15)
    expect(iso).toBe(new Date('2026-12-20T09:45:00').toISOString())
    expect(calcularRecordatorioAt('', '10:00', 15)).toBeNull()
  })

  it('crea tareas con fecha, permite quitar fecha, cambiar estado y eliminar', async () => {
    const agenda = useAgenda()

    const tarea = await agenda.agregarTarea({
      titulo: 'Entregar set a Laura',
      fecha: '2026-12-24',
      hora: '14:00',
      prioridad: 'alta',
      recordatorioMinutos: 60
    })

    expect(agenda.tareas.value).toHaveLength(1)
    expect(agenda.tareasPorFecha.value['2026-12-24']).toHaveLength(1)
    expect(agenda.stats.value.conRecordatorio).toBe(1)

    await agenda.quitarFechaTarea(tarea.id)
    expect(agenda.tareasPorFecha.value['2026-12-24']).toBeUndefined()
    expect(agenda.tareas.value[0].recordatorioAt).toBeNull()

    await agenda.cambiarEstadoTarea(tarea.id, 'completada')
    expect(agenda.stats.value.completadas).toBe(1)

    await agenda.eliminarTarea(tarea.id)
    expect(agenda.tareas.value).toHaveLength(0)
  })

  it('expande eventos recurrentes semanales y permite marcar items de checklists', async () => {
    const agenda = useAgenda()
    const tarea = await agenda.agregarTarea({
      titulo: 'Revisión lunes',
      fecha: '2026-12-07',
      hora: '09:00',
      recurrencia: 'semanal',
      checklists: [
        { id: 'c1', titulo: 'Pasos', items: [{ id: 'i1', texto: 'Revisar stock', hecho: false }] }
      ]
    })

    const mapa = expandirTareasEnRango(agenda.tareas.value, '2026-12-01', '2026-12-31')
    expect(mapa['2026-12-07']).toHaveLength(1)
    expect(mapa['2026-12-14']).toHaveLength(1)
    expect(mapa['2026-12-21']).toHaveLength(1)
    expect(mapa['2026-12-28']).toHaveLength(1)

    await agenda.toggleChecklistItem(tarea.id, 'c1', 'i1')
    expect(agenda.tareas.value[0].checklists[0].items[0].hecho).toBe(true)
  })

  it('extrae minuta estructurada con checklist, etiqueta y fecha desde transcripción de reunión', () => {
    const minuta = parsearMinutaLocal(
      'Reunión con cliente Laura para cotizar 20 cajas. Enviar catálogo mañana a las 3 pm. Comprar cinta satinada.',
      '2026-12-20'
    )

    expect(minuta.titulo).toContain('Minuta:')
    expect(minuta.etiqueta).toBe('clientes')
    expect(minuta.fechaSugerida).toBe('2026-12-21')
    expect(minuta.horaSugerida).toBe('15:00')
    expect(minuta.checklist.length).toBeGreaterThanOrEqual(2)
  })
})
