/**
 * Presets de tema visual para la Tienda Pública y Linktree (Constructor CMD).
 * Permiten que cada marca elija su identidad independientemente de la paleta Craft-Tech del Dashboard.
 */

export const STORE_THEMES = [
  {
    id: 'botanico',
    nombre: 'Botánico',
    descripcion: 'Papel hueso, tinta carbón y verde bosque orgánico.',
    colors: {
      bg: '#F9F9F6',
      surface: '#FFFFFF',
      surfaceAlt: '#F2F1EC',
      ink: '#18181B',
      inkSoft: '#27272A',
      primary: '#2D5A4C',
      primaryHover: '#23473C',
      primarySoft: '#EBF3F0',
      primaryLight: '#A7C7BC',
      border: '#E5E5DF',
      heroOverlay: 'rgba(24, 24, 27, 0.72)'
    },
    linktree: {
      colorFondo: '#18181B',
      colorBoton: '#2D5A4C',
      colorTextoBoton: '#F9F9F6'
    }
  },
  {
    id: 'terracota',
    nombre: 'Atelier Terracota',
    descripcion: 'Lino cálido, barro cocido y acabados artesanales.',
    colors: {
      bg: '#FAF7F2',
      surface: '#FFFFFF',
      surfaceAlt: '#F3EDE4',
      ink: '#1E1B18',
      inkSoft: '#2D2722',
      primary: '#B55D3D',
      primaryHover: '#964A2E',
      primarySoft: '#F8ECE6',
      primaryLight: '#E3B49F',
      border: '#E7DFD5',
      heroOverlay: 'rgba(30, 27, 24, 0.72)'
    },
    linktree: {
      colorFondo: '#1E1B18',
      colorBoton: '#B55D3D',
      colorTextoBoton: '#FAF7F2'
    }
  },
  {
    id: 'boutique',
    nombre: 'Boutique Rose',
    descripcion: 'Estilo editorial elegante en ciruela y rosa empolvado.',
    colors: {
      bg: '#FAF8F6',
      surface: '#FFFFFF',
      surfaceAlt: '#F7EFE9',
      ink: '#1F1824',
      inkSoft: '#2D2334',
      primary: '#9E5A78',
      primaryHover: '#864662',
      primarySoft: '#F4E8EE',
      primaryLight: '#D99FB4',
      border: '#EADBDE',
      heroOverlay: 'rgba(31, 24, 36, 0.72)'
    },
    linktree: {
      colorFondo: '#1F1824',
      colorBoton: '#9E5A78',
      colorTextoBoton: '#FAF8F6'
    }
  },
  {
    id: 'minimal',
    nombre: 'Minimal Ink',
    descripcion: 'Neutro puro y alto contraste para que destaquen tus fotos.',
    colors: {
      bg: '#FAFAFA',
      surface: '#FFFFFF',
      surfaceAlt: '#F4F4F5',
      ink: '#09090B',
      inkSoft: '#18181B',
      primary: '#18181B',
      primaryHover: '#27272A',
      primarySoft: '#F4F4F5',
      primaryLight: '#D4D4D8',
      border: '#E4E4E7',
      heroOverlay: 'rgba(9, 9, 11, 0.72)'
    },
    linktree: {
      colorFondo: '#09090B',
      colorBoton: '#27272A',
      colorTextoBoton: '#FAFAFA'
    }
  }
]

export const DEFAULT_STORE_THEME_ID = 'botanico'

export function getStoreTheme(temaId) {
  return STORE_THEMES.find(t => t.id === temaId) || STORE_THEMES[0]
}

export function getStoreThemeCssVars(temaId) {
  const { colors } = getStoreTheme(temaId)
  return {
    '--color-store-bg': colors.bg,
    '--color-store-surface': colors.surface,
    '--color-store-surface-alt': colors.surfaceAlt,
    '--color-store-ink': colors.ink,
    '--color-store-ink-soft': colors.inkSoft,
    '--color-store-primary': colors.primary,
    '--color-store-primary-hover': colors.primaryHover,
    '--color-store-primary-soft': colors.primarySoft,
    '--color-store-primary-light': colors.primaryLight,
    '--color-store-border': colors.border
  }
}
