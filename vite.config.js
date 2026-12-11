import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { createKondoAiMiddleware } from './server/kondoAiHandler.js';
import { createKondoApiMiddleware } from './server/kondoApiHandler.js';

function kondoBackendPlugin(mode) {
  const env = loadEnv(mode, process.cwd(), '');
  const aiMiddleware = createKondoAiMiddleware({ env });
  const apiMiddleware = createKondoApiMiddleware({ env });

  const attachMiddleware = (server) => {
    server.middlewares.use('/api/kondo-ai', aiMiddleware);
    server.middlewares.use('/api/kondo', apiMiddleware);
  };

  return {
    name: 'kondo-backend-api',
    configureServer: attachMiddleware,
    configurePreviewServer: attachMiddleware,
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), kondoBackendPlugin(mode)],
}));
