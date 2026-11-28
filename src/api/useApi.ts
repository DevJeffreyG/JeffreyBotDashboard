import { createFetch } from '@vueuse/core'
import { ref } from 'vue'

const csrfToken = ref<string | null>(null)

function backendErrorMessage(data: unknown): string | undefined {
  if (data && typeof data === 'object') {
    const body = data as { status?: number; message?: unknown; error?: unknown }
    const message = body.message ?? body.error
    return typeof message === 'string' && message ? message : undefined
  }

  if (typeof data === 'string') {
    try {
      return backendErrorMessage(JSON.parse(data))
    } catch {
      return undefined
    }
  }

  return undefined
}

export const useApi = createFetch({
  baseUrl: import.meta.env.VITE_API_URL,
  options: {
    async beforeFetch({ options }) {
      if (csrfToken.value) {
        options.headers = {
          ...options.headers,
          'x-csrf-token': csrfToken.value,
        }
      }
      return { options }
    },
    async onFetchError(ctx) {
      console.error('Error en API:', ctx.error)
      const message = backendErrorMessage(ctx.data)
      return message ? { ...ctx, error: message } : ctx
    },
  },
  fetchOptions: {
    mode: 'cors',
    credentials: 'include',
  },
})

export async function initAnonymousSession() {
  if (csrfToken.value) return;

  try {
    const response = await fetch(`${import.meta.env.VITE_API_URL}/api/session/init`, {
      method: 'GET',
      credentials: 'include',
    })

    if (response.ok) {
      const data = await response.json()
      csrfToken.value = data.csrfToken
    }
  } catch (error) {
    console.error('No se pudo inicializar la sesión anónima:', error)
  }
}