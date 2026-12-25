import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The API accepts this origin only (CORS_ORIGIN), so fail instead of moving to another port
  server: { port: 5173, strictPort: true },
});
