import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  // 앱(Capacitor) 안에서는 파일로 열리니까 상대 경로로 빌드해요
  base: './',
  resolve: {
    alias: {
      '@platform': r('../../packages/platform/src/index.ts'),
      '@shared': r('../../shared'),
    },
  },
  server: {
    fs: { allow: [r('../..')] },
    // 개발할 때는 기존 서버(기본 localhost:3000)로 넘겨요: MM_SERVER=http://localhost:3941 npm run dev
    proxy: {
      '/api': { target: process.env.MM_SERVER ?? 'http://localhost:3000', changeOrigin: true },
      '/socket.io': { target: process.env.MM_SERVER ?? 'http://localhost:3000', ws: true, changeOrigin: true },
    },
  },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2500, // Phaser가 커서 경고 기준을 올려요
  },
});
