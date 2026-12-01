import { defineConfig } from 'vite'
import { devtools } from '@tanstack/devtools-vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import viteReact from '@vitejs/plugin-react'
import viteTsConfigPaths from 'vite-tsconfig-paths'
import { fileURLToPath, URL } from 'url'
import { generateCvData } from './scripts/generate-cv-data.js'

function cvContentPlugin() {
  return {
    name: 'cv-content-generator',
    async configureServer(server: { watcher: any; ws: any }) {
      await generateCvData()

      let timeout: ReturnType<typeof setTimeout> | undefined
      const regenerate = (file: string) => {
        if (!file.includes('/experiences/') || !file.endsWith('.md')) return
        if (timeout) clearTimeout(timeout)
        timeout = setTimeout(async () => {
          await generateCvData()
          server.ws.send({ type: 'full-reload' })
        }, 50)
      }

      server.watcher.on('add', regenerate)
      server.watcher.on('change', regenerate)
      server.watcher.on('unlink', regenerate)
    },
  }
}

const config = defineConfig({
  base: '/cv/',
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    outDir: 'dist/client',
    rollupOptions: {
      output: {
        entryFileNames: 'assets/[name]-[hash].js',
      },
    },
  },
  plugins: [
    cvContentPlugin(),
    // The event bus opens a second local port, which is not available in
    // some development environments and can prevent Vite from starting.
    devtools({ eventBusConfig: { enabled: false } }),
    tanstackRouter({
      routesDirectory: './src/routes',
      generatedRouteTree: './src/routeTree.gen.ts',
    }),
    // this is the plugin that enables path aliases
    viteTsConfigPaths({
      projects: ['./tsconfig.json'],
    }),
    viteReact(),
  ],
})

export default config
