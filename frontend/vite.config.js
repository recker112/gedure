import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import mkcert from 'vite-plugin-mkcert'
import oxlintPlugin from 'vite-plugin-oxlint'
import { existsSync, mkdirSync, renameSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Temas: módulos de datos puros (sin MUI ni navegador), así que se pueden
// importar aquí para inyectar los fondos en el script inline de index.html.
import themes from './src/themes/index.js'

// { variante: { light, dark } } con el background.default de cada tema.
const themeBackgrounds = Object.fromEntries(
  Object.entries(themes).map(([key, theme]) => [
    key,
    { light: theme.light.background.default, dark: theme.dark.background.default },
  ]),
)

// Script síncrono externo (/theme-init.js) para pintar el fondo del tema guardado
// antes de que cargue React, sin usar <script> inline (compatible con CSP estricta).
const themeInitScript = [
  'try {',
  `  var BG = ${JSON.stringify(themeBackgrounds)};`,
  '  var saved = JSON.parse(localStorage.getItem("gd.userConfig.theme"));',
  '  var variant = JSON.parse(localStorage.getItem("gd.userConfig.themeVariant"));',
  '  var dark = saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;',
  '  var mode = dark ? "dark" : "light";',
  '  document.documentElement.style.colorScheme = mode;',
  '  document.documentElement.style.backgroundColor = (BG[variant] || BG.default)[mode];',
  '} catch (e) {}',
  '',
].join('\n')

const themeBackground = () => ({
  name: 'theme-background',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (req.url?.split('?')[0] === '/theme-init.js') {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8')
        res.setHeader('Cache-Control', 'no-cache')
        res.end(themeInitScript)
        return
      }
      next()
    })
  },
  generateBundle() {
    this.emitFile({
      type: 'asset',
      fileName: 'theme-init.js',
      source: themeInitScript,
    })
  },
})

// El build se escribe DENTRO del backend: Laravel sirve los assets desde
// backend/public y el index.html compilado se instala como la vista Blade
// `app` (backend/resources/views/app.blade.php).
const publicDir = fileURLToPath(new URL('../backend/public', import.meta.url))
const viewsDir = fileURLToPath(new URL('../backend/resources/views', import.meta.url))

// emptyOutDir queda en false A PROPÓSITO: backend/public contiene archivos del
// esqueleto de Laravel versionados (index.php, .htaccess, robots.txt,
// favicon.ico) y el symlink storage; vaciarlo en un `npm run build` local los
// destruiría. Este plugin limpia solo lo que genera el propio build.
const laravelOutput = () => ({
  name: 'laravel-output',
  apply: 'build',
  buildStart() {
    rmSync(`${publicDir}/assets`, { recursive: true, force: true })
    rmSync(`${publicDir}/index.html`, { force: true })
    rmSync(`${publicDir}/theme-init.js`, { force: true })
  },
  // Síncrono (renameSync): a diferencia de un `exec('mv ...')` sin await no hay
  // condición de carrera con el fin del proceso de `vite build`.
  closeBundle() {
    const html = `${publicDir}/index.html`
    if (!existsSync(html)) return
    mkdirSync(viewsDir, { recursive: true })
    renameSync(html, `${viewsDir}/app.blade.php`)
  },
})

// Backend al que el dev server reenvía la API. La SPA llama siempre a la
// ruta relativa `/api/v1` (store/services/ReduxDefault.js): en producción
// Laravel sirve SPA y API en el mismo origen, y en desarrollo este proxy hace
// lo mismo desde https://localhost:5173, sin CORS. Por defecto el puerto HTTP
// del contenedor `app` (docker-compose.yml); se cambia con API_PROXY_TARGET en
// frontend/.env o en el entorno (p. ej. https://localhost si se prefiere el
// 443 de Caddy: su CA local no la conoce Node, de ahí `secure: false`).
const DEFAULT_API_PROXY_TARGET = 'http://localhost:80'

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  // Prefijo '' para leer también variables sin VITE_ (no llegan al cliente).
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env }
  const apiProxyTarget = env.API_PROXY_TARGET || DEFAULT_API_PROXY_TARGET

  return {
    build: {
      outDir: '../backend/public',
      emptyOutDir: false,
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor-react',
                test: /node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//,
                tags: ['$initial'],
                priority: 30,
              },
              {
                name: 'vendor-mui',
                test: /node_modules\/(@mui|@emotion|@popperjs|react-transition-group|clsx|hoist-non-react-statics)\//,
                tags: ['$initial'],
                priority: 25,
              },
              {
                name: 'vendor-redux',
                test: /node_modules\/(@reduxjs|redux|react-redux|immer|reselect|sonner)\//,
                tags: ['$initial'],
                priority: 20,
              },
              {
                name: 'app-shared',
                test: /\/src\//,
                tags: ['$initial'],
                minShareCount: 2,
                priority: 10,
              },
              {
                name: 'vendor-realtime',
                test: /node_modules\/(laravel-echo|pusher-js)\//,
                priority: 15,
              },
            ],
          },
        },
      },
    },
    plugins: [
      // React Compiler por la vía nativa en Rust (oxc-transform-react).
      // La alternativa con babel-plugin-react-compiler y @rolldown/plugin-babel
      // duplica el tiempo de build; ésta memoiza lo mismo sin Babel.
      react({ compiler: true }),
      // Oxlint dentro de Vite (usa el oxlint instalado y frontend/.oxlintrc.json).
      // En dev (`vite`) solo informa al arrancar y en cada HMR, sin bloquear; en
      // `vite build` falla con errores de lint (los warnings no). Vitest carga
      // esta misma config, por eso se excluye con process.env.VITEST.
      !process.env.VITEST && oxlintPlugin({ failOnError: command === 'build' }),
      laravelOutput(),
      themeBackground(),
      // HTTPS del dev server con un certificado local de mkcert (se guarda en
      // frontend/certs, ignorado por git y por Docker; incluye la clave de la CA).
      // Solo `vite`/`vite dev`: vitest también usa command 'serve', por eso se
      // excluye con process.env.VITEST; `vite build` queda fuera por command.
      command === 'serve' && !process.env.VITEST && mkcert({ savePath: './certs' }),
    ],
    server: {
      proxy: {
        // /api/v1/* y /api/broadcasting/auth.
        '/api': {
          target: apiProxyTarget,
          changeOrigin: true,
          secure: false,
        },
        // WebSocket de Laravel Reverb (/app).
        '/app': {
          target: apiProxyTarget,
          changeOrigin: true,
          secure: false,
          ws: true,
        },
      },
    },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: './src/setupTests.js',
      css: false,
      // Las pruebas de rutas esperan la descarga de chunks lazy (findBy* con 8 s).
      testTimeout: 15000,
    },
  }
})
