import process from 'node:process'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  // Anything named VITE_* is compiled into the public bundle
  const exposed = Object.keys(env).filter((key) => key.startsWith('VITE_') && /SECRET|PRIVATE_KEY/.test(key))
  if (exposed.length > 0) {
    throw new Error(
      `${exposed.join(', ')} would be visible to every visitor. Remove the VITE_ prefix and use it on the backend only.`
    )
  }

  return {
    devtools: {
      // Remove this `apply` property to enable devtools for build as well
      apply: 'serve',
    },
    plugins: [react()],
    define: {
      // Accepts the name shown in the Privy dashboard as well. The app ID is public, the app secret is not.
      'import.meta.env.VITE_PRIVY_APP_ID': JSON.stringify(env.VITE_PRIVY_APP_ID || env.PRIVY_APP_ID || ''),
    },
  }
})
