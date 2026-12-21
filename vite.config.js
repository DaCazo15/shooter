import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    vue({
      template: {
        compilerOptions: {
          isCustomElement: (tag) => tag === 'model-viewer'
        }
      }
    }),
    tailwindcss()
  ],
  build: {
    sourcemap: false,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'vendor-three', test: /[\\/]node_modules[\\/]three[\\/]/ },
            { name: 'vendor-model-viewer', test: /[\\/]node_modules[\\/]@google[\\/]/ },
            { name: 'vendor-scanner', test: /[\\/]node_modules[\\/]html5-qrcode[\\/]/ },
            { name: 'vendor-pdf', test: /[\\/]node_modules[\\/]jspdf[\\/]/ }
          ]
        }
      }
    }
  }
})
