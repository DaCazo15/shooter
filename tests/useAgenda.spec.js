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

import { useAgenda, calcularRecordatorioAt } from '../src/composables/useAgenda'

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
})
