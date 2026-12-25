import type { Position } from './types';

export type ProfileInput = {
  displayName: string;
  position: Position | null;
  /** Kartta adın altında görünen lakap (isteğe bağlı). */
  nickname?: string | null;
  /** Forma numarası 1–99 (isteğe bağlı). */
  shirtNumber?: number | null;
};
export type ProfileErrors = { displayName?: 'required' | 'too_long'; nickname?: 'too_long'; shirtNumber?: 'range' };
export type ProfileValidation = { ok: true } | { ok: false; errors: ProfileErrors };

export const MAX_NAME_LENGTH = 30;
export const MAX_NICKNAME_LENGTH = 20;

export function validateProfile(input: ProfileInput): ProfileValidation {
  const errors: ProfileErrors = {};
  const name = input.displayName.trim();
  if (name.length === 0) errors.displayName = 'required';
  else if (name.length > MAX_NAME_LENGTH) errors.displayName = 'too_long';
  if ((input.nickname ?? '').trim().length > MAX_NICKNAME_LENGTH) errors.nickname = 'too_long';
  const n = input.shirtNumber;
  if (n !== null && n !== undefined && (!Number.isInteger(n) || n < 1 || n > 99)) errors.shirtNumber = 'range';
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true };
}
