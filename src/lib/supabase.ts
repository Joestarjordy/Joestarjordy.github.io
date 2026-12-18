import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl as string, supabaseAnonKey as string)
  : null

export type ContactMessagePayload = {
  name: string
  email: string
  message: string
}

export async function submitContactMessage(payload: ContactMessagePayload): Promise<void> {
  if (!supabase || !supabaseUrl) {
    throw new Error('Contact service is not configured yet. Please email me directly instead.')
  }

  const endpoint = `${supabaseUrl}/rest/v1/messages`
  console.info('[API REQ]', 'POST', endpoint, {
    hasName: payload.name.length > 0,
    hasEmail: payload.email.length > 0,
    messageLength: payload.message.length,
  })

  try {
    const { error, status, statusText } = await supabase
      .from('messages')
      .insert({
        name: payload.name,
        email: payload.email,
        message: payload.message,
      })

    if (error) {
      console.error('[API ERR]', endpoint, error.message, error.details ?? error.code)
      throw new Error('Failed to send your message. Please try again or email me directly.')
    }

    console.info('[API RES]', endpoint, status, statusText || 'Created')
  } catch (err) {
    if (err instanceof Error) {
      console.error('[API ERR]', endpoint, err.message, err.stack)
      throw err
    }
    console.error('[API ERR]', endpoint, 'Unexpected error submitting contact message')
    throw new Error('Unexpected error while sending your message. Please try again.')
  }
}
