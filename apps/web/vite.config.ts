import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue({ template: { compilerOptions: { isCustomElement: (tag) => tag === 'meal-insights' } } })],
  resolve: { dedupe: ['vue', 'react', 'react-dom'] },
  server: { proxy: { '/api': 'http://localhost:8787' } },
  test: {
    environment: 'jsdom',
    coverage: {
      provider: 'v8',
      include: ['src/domain/**/*.ts', 'src/services/**/*.ts'],
      thresholds: { lines: 50, functions: 50, statements: 50, branches: 50 },
    },
  },
})
