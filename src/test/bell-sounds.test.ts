import { describe, expect, it } from 'vitest';
import { bellScore, parseBellPreference } from '@/lib/campus/bell-sounds';

describe('class bell preferences and timing', () => {
  it('plays the campus melody for five seconds', () => {
    expect(bellScore('clock').at(-1)?.end).toBe(5);
  });
  it('plays the marimba tune for five seconds', () => {
    expect(bellScore('marimba').at(-1)?.end).toBe(5);
  });
  it('keeps the urgent option at four seconds', () => {
    expect(bellScore('urgent').at(-1)?.end).toBe(4);
  });
  it('keeps the gentle option at two seconds', () => {
    expect(bellScore('gentle').at(-1)?.end).toBe(2);
  });
  it('restores the chosen tone and optional boost', () => {
    expect(parseBellPreference('{"tone":"marimba","boost":true}')).toEqual({ tone: 'marimba', boost: true });
  });
  it('defaults safely when saved preferences are invalid', () => {
    expect(parseBellPreference('{"tone":"unknown","boost":"true"}')).toEqual({ tone: 'clock', boost: false });
    expect(parseBellPreference('bad json')).toEqual({ tone: 'clock', boost: false });
  });
});