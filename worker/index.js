import { buildCorsHeaders, handleCopilotPost } from '../api/copilotCore.js'

export default {
  async fetch(request, env) {
    const url = new URL(request.url)

    if (url.pathname === '/api/copilot') {
      const origin = request.headers.get('origin') || ''

      if (request.method === 'OPTIONS') {
        return new Response(null, {
          status: 204,
          headers: buildCorsHeaders(origin)
        })
      }

      if (request.method === 'POST') {
        const startedAt = Date.now()
        const { outcome, mode, response } = await handleCopilotPost(request, env)
        console.info(
          JSON.stringify({
            event: 'copilot.request',
            outcome,
            mode,
            durationMs: Date.now() - startedAt
          })
        )
        return response
      }

      return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
        status: 405,
        headers: {
          'Content-Type': 'application/json',
          ...buildCorsHeaders(origin)
        }
      })
    }

    return env.ASSETS.fetch(request)
  }
}
