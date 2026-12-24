import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Serves api/review.js during `npm run dev`, the same handler Vercel runs.
const devApi = (env) => ({
  name: 'dev-api',
  configureServer(server) {
    Object.assign(process.env, env);
    server.middlewares.use('/api/review', async (req, res) => {
      const { default: handler } = await server.ssrLoadModule('/api/review.js');
      let raw = '';
      for await (const chunk of req) raw += chunk;
      try { req.body = JSON.parse(raw || '{}'); } catch { req.body = {}; }
      res.status = (code) => ((res.statusCode = code), res);
      res.json = (data) => {
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(data));
      };
      await handler(req, res);
    });
  },
});

export default defineConfig(({ mode }) => ({
  plugins: [react(), devApi(loadEnv(mode, process.cwd(), 'GEMINI'))],
}));
