import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { z } from 'npm:zod@3.23.8'
import { EmailAPIError } from 'npm:@lovable.dev/email-js@0.17.0'
import { TEMPLATES } from '../_shared/transactional-email-templates/registry.ts'
import {
  hashIdempotencyKey,
  sendTemplateEmailAndLog,
} from '../_shared/transactional-email-templates/send-and-log.ts'

// Sends the app emails that the screens trigger (quotes, negotiations,
// adjustments, supplier data confirmation, occurrence tracking). It keeps the
// request and response contract those screens already used, and sends through
// Lovable's managed email API instead of the old queue.
//
// Only the templates listed here can be sent from a screen. The occurrence
// notification is sent by its own function and is not accepted here.
const BROWSER_TEMPLATES = new Set<string>([
  'occurrence-tracking',
  'supplier-invite',
  'budget-results-to-client',
  'supplier-winner-notification',
  'negotiation-proposal-to-supplier',
  'adjustment-quote-request-to-supplier',
  'adjustment-final-to-client',
  'adjustment-final-to-supplier',
  'supplier-data-confirmation',
  'supplier-quote-submitted',
])

const BodySchema = z
  .object({
    templateName: z.string().min(1).max(100).optional(),
    template_name: z.string().min(1).max(100).optional(),
    recipientEmail: z.string().max(320).optional(),
    recipient_email: z.string().max(320).optional(),
    idempotencyKey: z.string().max(1000).optional(),
    idempotency_key: z.string().max(1000).optional(),
    templateData: z.record(z.any()).optional(),
    fromName: z.string().optional().nullable(),
    replyTo: z.string().optional().nullable(),
  })
  .passthrough()

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function json(data: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !supabaseServiceKey) {
    console.error('Missing required environment variables')
    return json({ error: 'Server configuration error' }, 500)
  }

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return json({ error: 'Invalid JSON in request body' }, 400)
  }

  const parsed = BodySchema.safeParse(raw)
  if (!parsed.success) {
    return json({ error: parsed.error.flatten().fieldErrors }, 400)
  }
  const body = parsed.data

  const templateName = body.templateName || body.template_name
  if (!templateName) {
    return json({ error: 'templateName is required' }, 400)
  }

  const template = BROWSER_TEMPLATES.has(templateName) ? TEMPLATES[templateName] : undefined
  if (!template) {
    console.error('Template not available', { templateName })
    return json({ error: `Template '${templateName}' not found.` }, 404)
  }

  // A template-level fixed recipient takes precedence over the caller's.
  const recipient = (template.to || body.recipientEmail || body.recipient_email || '').trim()
  if (!recipient) {
    return json(
      { error: 'recipientEmail is required (unless the template defines a fixed recipient)' },
      400
    )
  }
  if (!EMAIL_RE.test(recipient)) {
    return json({ error: 'Invalid recipientEmail address' }, 400)
  }

  let fromName: string | undefined
  if (typeof body.fromName === 'string' && body.fromName.trim()) {
    // Strip characters that could break the From header.
    fromName = body.fromName.trim().replace(/["<>\r\n]/g, '').slice(0, 80) || undefined
  }

  let replyTo: string | undefined
  if (typeof body.replyTo === 'string' && body.replyTo.trim()) {
    const candidate = body.replyTo.trim()
    if (!EMAIL_RE.test(candidate)) {
      return json({ error: 'Invalid replyTo email address' }, 400)
    }
    replyTo = candidate
  }

  const rawKey = body.idempotencyKey || body.idempotency_key
  const idempotencyKey = rawKey ? await hashIdempotencyKey(rawKey) : crypto.randomUUID()

  const supabase = createClient(supabaseUrl, supabaseServiceKey)

  try {
    const result = await sendTemplateEmailAndLog(supabase, templateName, recipient, {
      templateData: body.templateData ?? {},
      idempotencyKey,
      replyTo,
      fromName,
    })

    if (result.status === 'suppressed') {
      console.log('Email suppressed', { templateName })
      return json({ success: false, reason: 'email_suppressed' })
    }

    console.log('App email sent', { templateName })
    return json({ success: true })
  } catch (error) {
    const code = error instanceof EmailAPIError ? error.code : undefined
    const status = error instanceof EmailAPIError ? error.status : undefined
    console.error('Failed to send app email', {
      templateName,
      code,
      status,
      message: error instanceof Error ? error.message : String(error),
    })
    return json({ error: 'Failed to send email', ...(code ? { code } : {}) }, status === 429 ? 429 : 500)
  }
})
