import React from 'react'
import { Body, Button, Container, Head, Heading, Hr, Html, Preview, Section, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  name?: string
  faculty?: string
  department?: string
  level?: string
}

const PORTAL_URL = 'https://mycampulse.app/portal'

const WelcomeEmail = ({ name, faculty, department, level }: Props) => {
  const details = [faculty, department, level].filter(Boolean).join(' · ')
  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>Your Campulse portal is ready — campus updates picked for you.</Preview>
      <Body style={main}>
        <Container style={container}>
          <Text style={brand}>
            cam<span style={brandAccent}>pulse.</span>
          </Text>
          <Heading style={heading}>Welcome to Campulse{name ? `, ${name}` : ''}.</Heading>
          <Text style={text}>
            Your student portal is ready. From now on, campus stories, events, and opportunities
            that match you land in one place — your portal.
          </Text>
          {details ? (
            <Section style={card}>
              <Text style={cardLabel}>Your campus corner</Text>
              <Text style={cardValue}>{details}</Text>
              <Text style={cardHint}>
                We use this to show you updates for your faculty and level. You can change it
                anytime on your account page.
              </Text>
            </Section>
          ) : (
            <Section style={card}>
              <Text style={cardHint}>
                Tip: add your faculty, department, and level on your account page so we can show
                you updates that actually matter to you.
              </Text>
            </Section>
          )}
          <Button style={button} href={PORTAL_URL}>
            Open my portal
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
  component: WelcomeEmail,
  subject: (data: Record<string, any>) =>
    `Welcome to Campulse${data['name'] ? `, ${data['name']}` : ''} — your portal is ready`,
  displayName: 'Welcome email',
  previewData: {
    name: 'Vicenza',
    faculty: 'Technology',
    department: 'Computer Science and Engineering',
    level: '200 level',
  },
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
const cardValue = { fontSize: '15px', fontWeight: 700, color: '#232f4b', margin: '0 0 6px' }
const cardHint = { fontSize: '12px', lineHeight: '18px', color: '#6b7490', margin: '0' }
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
