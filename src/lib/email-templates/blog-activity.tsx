import React from 'react'
import { Body, Button, Container, Head, Heading, Html, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  name?: string
  title?: string
  kind?: 'like' | 'comment' | 'views'
  actor?: string
  views?: number
  comment?: string
  link?: string
}

const line = ({ kind, actor, views }: Props) =>
  kind === 'like' ? `${actor || 'A student'} liked your blog`
  : kind === 'comment' ? `${actor || 'A student'} commented on your blog`
  : `Your blog just reached ${views ?? 0} views`

const Email = (p: Props) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>{line(p)}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>cam<span style={{ color: '#F25C54' }}>pulse.</span></Text>
        <Heading style={h1}>{line(p)}</Heading>
        <Text style={text}>{p.name ? `Hi ${p.name},` : 'Hi there,'}</Text>
        <Text style={text}>There's new activity on “{p.title || 'your blog'}”.</Text>
        {p.kind === 'comment' && p.comment ? <Text style={quote}>“{p.comment}”</Text> : null}
        {p.link ? <Button href={p.link} style={button}>Open your blog</Button> : null}
        <Text style={footer}>Campulse — The Student Signal.</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: (d: Record<string, any>) => line(d as Props),
  displayName: 'Blog activity alert',
  previewData: { name: 'Vicenza', title: 'Night reading at Hezekiah', kind: 'comment', actor: 'Tolu', comment: 'Great read!', link: 'https://mycampulse.app/blogs' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '24px 28px', maxWidth: '560px' }
const brand = { fontSize: '22px', fontWeight: 800, color: '#14213D', margin: '0 0 16px' }
const h1 = { fontSize: '20px', color: '#14213D', margin: '0 0 16px' }
const text = { fontSize: '14px', lineHeight: '22px', color: '#333333' }
const quote = { fontSize: '14px', lineHeight: '22px', color: '#333333', borderLeft: '3px solid #F25C54', paddingLeft: '12px' }
const button = { backgroundColor: '#F25C54', color: '#ffffff', padding: '10px 18px', borderRadius: '6px', fontSize: '14px', fontWeight: 600 }
const footer = { fontSize: '12px', color: '#888888', marginTop: '24px' }
