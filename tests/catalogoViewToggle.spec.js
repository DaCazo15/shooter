import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import CatalogoViewToggle from '../src/components/features/catalogo/CatalogoViewToggle.vue'

describe('CatalogoViewToggle', () => {
  it('muestra las opciones Un cuadro, 2 cuadros, 3 cuadros y 4 cuadros con icono y actualiza modelValue', async () => {
    const wrapper = mount(CatalogoViewToggle, {
      props: { modelValue: 1 }
    })

    const btn = wrapper.find('[data-testid="catalogo-view-toggle-btn"]')
    expect(btn.text()).toContain('1 cuadro')

    await btn.trigger('click')

    for (const [cols, label] of [
      [1, 'Un cuadro'],
      [2, '2 cuadros'],
      [3, '3 cuadros'],
      [4, '4 cuadros']
    ]) {
      const opt = wrapper.find(`[data-testid="catalogo-view-opt-${cols}"]`)
      expect(opt.exists()).toBe(true)
      expect(opt.text()).toContain(label)
      expect(opt.find('svg').exists()).toBe(true)
    }

    await wrapper.find('[data-testid="catalogo-view-opt-3"]').trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([[3]])
  })
})
