import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import fs from 'node:fs'
import path from 'node:path'

function vercelApiDevPlugin(): Plugin {
  return {
    name: 'vercel-api-dev',
    configureServer(server) {
      const env = loadEnv('development', process.cwd(), '')
      for (const [key, value] of Object.entries(env)) {
        if (process.env[key] === undefined) {
          process.env[key] = value
        }
      }

      server.middlewares.use('/api', async (req, res, next) => {
        const rawUrl = req.url || '/'
        const url = new URL(rawUrl, 'http://localhost')
        const cleanPath = url.pathname.replace(/^\/+|\/+$/g, '')
        if (!cleanPath || cleanPath.startsWith('_')) {
          next()
          return
        }

        const filePath = path.resolve(process.cwd(), 'api', `${cleanPath}.ts`)
        if (!fs.existsSync(filePath)) {
          res.statusCode = 404
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: `API route /api/${cleanPath} not found` }))
          return
        }

        try {
          const chunks: Buffer[] = []
          for await (const chunk of req) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
          }
          const rawBody = Buffer.concat(chunks).toString('utf8')

          const query: Record<string, string> = {}
          url.searchParams.forEach((v, k) => {
            query[k] = v
          })

          const vercelReq = Object.assign(req, {
            query,
            body: rawBody ? JSON.parse(rawBody) : undefined,
          })

          const vercelRes = Object.assign(res, {
            status(code: number) {
              res.statusCode = code
              return vercelRes
            },
            json(data: unknown) {
              if (!res.getHeader('Content-Type')) {
                res.setHeader('Content-Type', 'application/json')
              }
              res.end(JSON.stringify(data))
              return vercelRes
            },
          })

          const mod = await server.ssrLoadModule(`/api/${cleanPath}.ts`)
          if (typeof mod.default !== 'function') {
            res.statusCode = 500
            res.end(JSON.stringify({ error: 'Invalid API handler' }))
            return
          }

          await mod.default(vercelReq, vercelRes)
        } catch (err) {
          console.error('Local API error:', err)
          if (!res.headersSent) {
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'Internal server error' }))
          }
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vercelApiDevPlugin(),
    react(),
    babel({ presets: [reactCompilerPreset()] })
  ],
})
