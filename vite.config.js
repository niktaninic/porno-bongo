import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// wszystko w jednym pliku bo kolektywizacja
export default defineConfig({ plugins: [react(), viteSingleFile()], build: { target: 'es2022' }, server: { proxy: { '/api': 'http://localhost:3000' } } })
