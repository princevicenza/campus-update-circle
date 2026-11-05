import React from 'react'
import { Body, Button, Container, Head, Heading, Hr, Html, Preview, Section, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  name?: string
  title?: string
  status?: 'published' | 'rejected'
}

const PORTAL_URL = 'https://mycampulse.app/portal'

const SubmissionStatusEmail = ({ name, title, status }: Props) => {
  const published = status === 'published'
  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>
        {published
          ? `Your story "${title ?? 'Untitled'}" is now live on Campulse.`
          : `Update on your Campulse submission "${title ?? 'Untitled'}".`}
      </Preview>
      <Body style={main}>
        <Container style={container}>
          <Text style={brand}>
            cam<span style={brandAccent}>pulse.</span>
          </Text>
          <Heading style={heading}>
            {published ? 'Your story is live.' : 'Your submission was reviewed.'}
          </Heading>
          <Text style={text}>Hi{name ? ` ${name}` : ''},</Text>
          <Section style={card}>
            <Text style={cardLabel}>{published ? 'Published' : 'Not published this time'}</Text>
            <Text style={cardValue}>{title ?? 'Your submission'}</Text>
          </Section>
          <Text style={text}>
            {published
              ? 'Thank you for sharing your signal with the campus. Your story is now visible on the Campulse feed and in your portal.'
              : 'Our editors reviewed your submission and decided not to publish it this time. This usually means we could not verify the source or it did not meet the community guidelines. You are welcome to revise and submit again.'}
          </Text>
          <Button style={button} href={PORTAL_URL}>
            View in my portal
          </Button>
          <Hr style={hr} />
          <Text style={footer}>
            Campulse — The Student Signal. An independent, student-led platform for the OAU
            community. Not an official university channel.
          </Text>
        </Container>
      </Body>
    </Html>
  )
}

export const template = {
  component: SubmissionStatusEmail,
  subject: (data: Record<string, any>) =>
    data['status'] === 'published'
      ? `Your story is live: ${data['title'] ?? 'Campulse submission'}`
      : `Update on your submission: ${data['title'] ?? 'Campulse submission'}`,
  displayName: 'Submission status update',
  previewData: { name: 'Vicenza', title: 'Night reading at Hezekiah Oluwasanmi Library', status: 'published' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: "'DM Sans', Arial, sans-serif" }
const container = { padding: '32px 24px', maxWidth: '560px' }
const brand = { fontSize: '22px', fontWeight: 800, color: '#232f4b', margin: '0 0 24px' }
const brandAccent = { color: '#e36d4c' }
const heading = { fontSize: '24px', fontWeight: 800, color: '#232f4b', margin: '0 0 12px' }
const text = { fontSize: '14px', lineHeight: '22px', color: '#3d4763', margin: '0 0 16px' }
const card = {
  backgroundColor: '#f2f4fa',
  borderRadius: '8px',
  padding: '16px 20px',
  margin: '0 0 20px',
}
const cardLabel = {
  fontSize: '11px',
  fontWeight: 700,
  textTransform: 'uppercase' as const,
  letterSpacing: '0.08em',
  color: '#e36d4c',
  margin: '0 0 4px',
}
const cardValue = { fontSize: '15px', fontWeight: 700, color: '#232f4b', margin: '0' }
const button = {
  backgroundColor: '#e36d4c',
  color: '#ffffff',
  fontSize: '14px',
  fontWeight: 700,
  borderRadius: '8px',
  padding: '12px 24px',
  textDecoration: 'none',
}
const hr = { borderColor: '#e8eaf1', margin: '28px 0 16px' }
const footer = { fontSize: '11px', lineHeight: '16px', color: '#8a92a8', margin: '0' }
