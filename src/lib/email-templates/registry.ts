import type { ComponentType } from 'react'
import { template as welcomeTemplate } from './welcome'
import { template as submissionStatusTemplate } from './submission-status'
import { template as blogActivityTemplate } from './blog-activity'
import { template as directMessageTemplate } from './direct-message'

export interface TemplateEntry {
  component: ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  displayName?: string
  previewData?: Record<string, any>
  /** Fixed recipient — overrides caller-provided recipientEmail when set. */
  to?: string
}

/**
 * Template registry — maps template names to their React Email components.
 * Import and register new templates here after creating them in this directory.
 */
export const TEMPLATES: Record<string, TemplateEntry> = {
  'welcome': welcomeTemplate,
  'submission-status': submissionStatusTemplate,
  'blog-activity': blogActivityTemplate,
  'direct-message': directMessageTemplate,
}
