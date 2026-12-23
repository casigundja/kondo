import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { createKondoAiMiddleware } from './server/kondoAiHandler.js';
import { createKondoApiMiddleware } from './server/kondoApiHandler.js';
import { getLocalSqliteClient } from './server/localSqlite.js';

function kondoBackendPlugin(mode) {
  const attachMiddleware = (server) => {
    const env = loadEnv(mode, process.cwd(), '');
    const localDb = getLocalSqliteClient();
    const aiMiddleware = createKondoAiMiddleware({ env });
    const apiMiddleware = createKondoApiMiddleware({ env, poolOverride: localDb });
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
