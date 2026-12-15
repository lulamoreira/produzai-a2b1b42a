import { createClient } from 'npm:@supabase/supabase-js@2'
import { createEmailWebhookHandler } from 'npm:@lovable.dev/email-js@0.17.0'

// Keeps the app's own record of delivery outcomes (bounces, spam complaints,
// unsubscribes). These tables are a convenience view only: Lovable blocks
// suppressed recipients at send time, so nothing here decides whether an
// email is sent.

type Reason = 'bounce' | 'complaint' | 'unsubscribe'

const LOG_STATUS: Record<Reason, 'bounced' | 'complained' | 'suppressed'> = {
  bounce: 'bounced',
  complaint: 'complained',
  unsubscribe: 'suppressed',
}

const LOG_MESSAGE: Record<Reason, string> = {
  bounce: 'Permanent bounce — email address is invalid or rejected',
  complaint: 'Spam complaint — recipient marked email as spam',
  unsubscribe: 'Recipient unsubscribed',
}

interface EmailEvent {
  event_id: string
  data: { recipient: string; message_id?: string | null }
}

async function recordSuppression(event: EmailEvent, reason: Reason): Promise<void> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Server configuration error')
  }
  const supabase = createClient(supabaseUrl, supabaseServiceKey)
  const email = event.data.recipient.toLowerCase()

  // 1. Upsert the suppression record (idempotent — safe for redeliveries).
  const { error: suppressError } = await supabase
    .from('suppressed_emails')
    .upsert({ email, reason, metadata: null }, { onConflict: 'email' })
  if (suppressError) {
    console.error('Failed to upsert suppressed email', {
      event_id: event.event_id,
      code: suppressError.code,
      message: suppressError.message,
    })
    throw new Error('Failed to write suppression')
  }

  // 2. Append a log entry for the event (never update existing rows).
  const { error: insertError } = await supabase.from('email_send_log').insert({
    message_id: event.data.message_id ?? null,
    template_name: 'system',
    recipient_email: email,
    status: LOG_STATUS[reason],
    error_message: LOG_MESSAGE[reason],
    metadata: null,
  })
  if (insertError) {
    console.error('Failed to insert email_send_log', {
      event_id: event.event_id,
      code: insertError.code,
      message: insertError.message,
    })
    throw new Error('Failed to write send log')
  }

  console.log('Suppression processed', { event_id: event.event_id, reason })
}

const handler = createEmailWebhookHandler({
  apiKey: Deno.env.get('LOVABLE_API_KEY')!,
  on: {
    // Throwing makes Lovable redeliver the event.
    'email.bounced': async (event) => {
      await recordSuppression(event, 'bounce')
    },
    'email.complaint': async (event) => {
      await recordSuppression(event, 'complaint')
    },
    'email.unsubscribed': async (event) => {
      await recordSuppression(event, 'unsubscribe')
    },
  },
})

Deno.serve((req) => handler(req))
