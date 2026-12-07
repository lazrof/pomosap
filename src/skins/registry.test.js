import { describe, expect, it } from 'vitest';
import { resolveSkinFromPath } from './registry.js';

describe('Skin registry routing', () => {
  it('returns null for the classic root path', () => {
    expect(resolveSkinFromPath('/')).toBeNull();
    expect(resolveSkinFromPath('')).toBeNull();
  });

  it('resolves /skin and /skin/vadin to the Vadín skin', () => {
    expect(resolveSkinFromPath('/skin')?.id).toBe('vadin');
    expect(resolveSkinFromPath('/skin/')?.id).toBe('vadin');
    expect(resolveSkinFromPath('/skin/vadin')?.id).toBe('vadin');
    expect(resolveSkinFromPath('/skin/unknown')?.id).toBe('vadin');
  });
});
