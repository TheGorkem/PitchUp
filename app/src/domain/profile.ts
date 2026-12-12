import type { Position } from './types';

export type ProfileInput = { displayName: string; position: Position | null };
export type ProfileValidation =
  | { ok: true }
  | { ok: false; errors: { displayName?: 'required' | 'too_long' } };

export const MAX_NAME_LENGTH = 30;

export function validateProfile(input: ProfileInput): ProfileValidation {
  const name = input.displayName.trim();
  if (name.length === 0) return { ok: false, errors: { displayName: 'required' } };
  if (name.length > MAX_NAME_LENGTH) return { ok: false, errors: { displayName: 'too_long' } };
  return { ok: true };
}
