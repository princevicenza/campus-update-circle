import React from 'react'
import { Body, Button, Container, Head, Heading, Html, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  name?: string
  sender?: string
  username?: string
  link?: string
}

const line = ({ sender, username }: Props) =>
  `${username ? `@${username}` : sender || 'A member'} sent you a message on Campulse`

const Email = (p: Props) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>{line(p)}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>cam<span style={{ color: '#F25C54' }}>pulse.</span></Text>
        <Heading style={h1}>{line(p)}</Heading>
        <Text style={text}>{p.name ? `Hi ${p.name},` : 'Hi there,'}</Text>
        <Text style={text}>{p.sender || 'A member'} wrote to you. Sign in to read and reply — messages stay private on Campulse.</Text>
        {p.link ? <Button href={p.link} style={button}>Read message</Button> : null}
        <Text style={footer}>You can change who can message you on your Campulse profile page.</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: (d: Record<string, any>) => line(d as Props),
  displayName: 'New direct message',
  previewData: { name: 'Vicenza', sender: 'Tolu Ade', username: 'tolu', link: 'https://mycampulse.app/messages' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '24px 28px', maxWidth: '560px' }
const brand = { fontSize: '22px', fontWeight: 800, color: '#14213D', margin: '0 0 16px' }
const h1 = { fontSize: '20px', color: '#14213D', margin: '0 0 16px' }
const text = { fontSize: '14px', lineHeight: '22px', color: '#333333' }
const button = { backgroundColor: '#F25C54', color: '#ffffff', padding: '10px 18px', borderRadius: '6px', fontSize: '14px', fontWeight: 600 }
const footer = { fontSize: '12px', color: '#888888', marginTop: '24px' }
