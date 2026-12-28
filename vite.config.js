import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import tailwindcss from '@tailwindcss/vite'

function localApiPlugin() {
  return {
    name: 'local-vercel-api',
    configureServer(server) {
      const env = loadEnv('development', process.cwd(), '')
      if (env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY) {
        process.env.GEMINI_API_KEY = env.GEMINI_API_KEY
      }

      server.middlewares.use('/api/ai_process', async (req, res, next) => {
        if (req.url && req.url !== '/' && req.url !== '') return next()

        const chunks = []
        for await (const chunk of req) {
          chunks.push(chunk)
        }
        const rawBody = Buffer.concat(chunks).toString('utf8')
        try {
          req.body = rawBody ? JSON.parse(rawBody) : {}
        } catch {
          req.body = rawBody
        }

        const wrappedRes = {
          statusCode: 200,
          setHeader: (k, v) => res.setHeader(k, v),
          status(code) {
            this.statusCode = code
            res.statusCode = code
            return this
          },
          json(payload) {
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify(payload))
          },
        }

        const { default: handler } = await server.ssrLoadModule('/api/ai_process.js')
        return handler(req, wrappedRes)
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [
    tailwindcss(),
    react(),
    localApiPlugin(),
  ],
})
