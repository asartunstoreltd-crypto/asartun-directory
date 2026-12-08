import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Reads .env (and the variables you set on Vercel)
  const env = loadEnv(mode, process.cwd(), '')
  const siteUrl = (env.VITE_SITE_URL || '').replace(/\/+$/, '')
  const supabaseUrl = (env.VITE_SUPABASE_URL || '').replace(/\/+$/, '')

  return {
    plugins: [
      react(),
      {
        // Fills the web address into index.html (share image needs a FULL address)
        name: 'asartun-html-vars',
        transformIndexHtml(html) {
          if (!siteUrl && mode === 'production') {
            console.warn('\n[asartun] VITE_SITE_URL is empty: the WhatsApp/Facebook share image will not work. Set it on Vercel.\n')
          }
          let out = html
          if (!supabaseUrl) out = out.replace(/\s*<link rel="preconnect"[^>]*__SUPABASE_URL__[^>]*>/, '')
          return out.replaceAll('__SITE_URL__', siteUrl).replaceAll('__SUPABASE_URL__', supabaseUrl)
        },
      },
    ],
  }
})
