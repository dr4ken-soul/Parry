import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('app/globals.css', 'utf8');
const token = (name: string) => css.match(new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`))?.[1];
const luminance = (hex: string) => {
  const channels = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255).map((value) => value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
};
const ratio = (foreground: string, background: string) => {
  const high = Math.max(luminance(foreground), luminance(background));
  const low = Math.min(luminance(foreground), luminance(background));
  return (high + 0.05) / (low + 0.05);
};

describe('WCAG 2.2 contrast', () => {
  it.each(['ink', 'ink-soft', 'ink-muted', 'pass', 'limit', 'veto'])('%s meets normal-text contrast on bg and surface', (name) => {
    const colour = token(name);
    expect(colour, `missing ${name}`).toBeDefined();
    expect(ratio(colour!, token('bg')!), `${name} on bg`).toBeGreaterThanOrEqual(4.5);
    expect(ratio(colour!, token('surface')!), `${name} on surface`).toBeGreaterThanOrEqual(4.5);
  });

  it.each(['#F7FAFC', '#C5CFD6', '#65727C', '#596570'])('%s meets large-wordmark contrast', (colour) => {
    expect(ratio(colour, token('bg')!)).toBeGreaterThanOrEqual(3);
  });
});
