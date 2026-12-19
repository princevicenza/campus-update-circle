import * as React from 'react'
import { render } from '@react-email/render'
import { TEMPLATES } from './registry'

// Server-only: reads BREVO_API_KEY. Never import from client components.

const SITE_NAME = "Campulse"
const FROM_DOMAIN = "mycampulse.app"

export type SendTemplateEmailResult =
  | { sent: true }
  | { sent: false; reason: 'recipient_suppressed' }

export interface SendTemplateEmailOptions {
  templateData?: Record<string, any>
  /** Retained for caller compatibility. */
  idempotencyKey?: string
  replyTo?: string
}

/**
 * Renders a registered React Email template and sends it through Brevo's
 * transactional SMTP API using the verified hello@mycampulse.app sender.
 */
export async function sendTemplateEmail(
  templateName: string,
  to: string,
  options: SendTemplateEmailOptions = {}
): Promise<SendTemplateEmailResult> {
  const apiKey = process.env['BREVO_API_KEY']
  if (!apiKey) {
    throw new Error('BREVO_API_KEY is not configured')
  }

  const template = TEMPLATES[templateName]
  if (!template) {
    throw new Error(
      `Template '${templateName}' not found. Available: ${Object.keys(TEMPLATES).join(', ')}`
    )
  }

  // Template-level `to` takes precedence — notification templates always
  // send to their fixed address.
  const recipient = template.to || to
  if (!recipient) {
    throw new Error('Recipient is required (the template defines no fixed recipient)')
  }

  const templateData = options.templateData ?? {}
  const element = React.createElement(template.component, templateData)
  const html = await render(element)
  const text = await render(element, { plainText: true })
  const subject =
    typeof template.subject === 'function'
      ? template.subject(templateData)
      : template.subject

  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-key': apiKey,
    },
    body: JSON.stringify({
      sender: { name: SITE_NAME, email: `hello@${FROM_DOMAIN}` },
      to: [{ email: recipient }],
      subject,
      htmlContent: html,
      textContent: text,
      tags: [templateName],
      ...(options.replyTo ? { replyTo: { email: options.replyTo } } : {}),
    }),
  })

  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw new Error(`Brevo email send failed (${res.status}): ${errText}`)
  }

  return { sent: true }
}
