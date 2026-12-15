import { EmailAPIError } from 'npm:@lovable.dev/email-js@0.17.0'
import {
  sendTemplateEmail,
  type SendTemplateEmailOptions,
} from './send-email.ts'

// Shared by the functions that send app emails: sends one registered template
// to one recipient and records the outcome in email_send_log (the audit trail
// the app keeps). The log row never decides the send result.

/** Minimal client shape, so callers may pass a supabase-js client from any import. */
interface LogClient {
  from(table: string): {
    insert(row: Record<string, unknown>): PromiseLike<{ error: { code?: string; message: string } | null }>
  }
}

export type SendAndLogResult = { status: 'sent' } | { status: 'suppressed' }

/** Stable, non-reversible key: Lovable logs idempotency keys, so no address may appear in one. */
export async function hashIdempotencyKey(raw: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))
  const hex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
  return `app-${hex}`
}

async function writeLog(
  supabase: LogClient,
  row: {
    message_id: string
    template_name: string
    recipient_email: string
    status: 'sent' | 'suppressed' | 'failed'
    error_message?: string
  }
): Promise<void> {
  try {
    const { error } = await supabase.from('email_send_log').insert(row)
    if (error) {
      console.error('Failed to write email_send_log', {
        code: error.code,
        message: error.message,
        status: row.status,
      })
    }
  } catch (err) {
    console.error('Failed to write email_send_log', {
      message: err instanceof Error ? err.message : String(err),
      status: row.status,
    })
  }
}

/**
 * Sends the template and logs 'sent', 'suppressed' or 'failed'.
 * A rate-limited send (429) waits the time Lovable asks for and is retried once.
 * Any failure other than a suppressed recipient is logged and rethrown.
 */
export async function sendTemplateEmailAndLog(
  supabase: LogClient,
  templateName: string,
  recipient: string,
  options: SendTemplateEmailOptions
): Promise<SendAndLogResult> {
  const messageId = crypto.randomUUID()
  const base = {
    message_id: messageId,
    template_name: templateName,
    recipient_email: recipient,
  }

  const attempt = () => sendTemplateEmail(templateName, recipient, options)

  try {
    let result
    try {
      result = await attempt()
    } catch (error) {
      if (error instanceof EmailAPIError && error.status === 429) {
        const waitSeconds = error.retryAfterSeconds ?? 60
        await new Promise((resolve) => setTimeout(resolve, waitSeconds * 1000))
        result = await attempt()
      } else {
        throw error
      }
    }

    if (result.sent === false && result.reason === 'recipient_suppressed') {
      await writeLog(supabase, { ...base, status: 'suppressed' })
      return { status: 'suppressed' }
    }

    await writeLog(supabase, { ...base, status: 'sent' })
    return { status: 'sent' }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    await writeLog(supabase, {
      ...base,
      status: 'failed',
      error_message: message.slice(0, 1000),
    })
    throw error
  }
}
