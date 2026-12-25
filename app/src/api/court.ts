import { supabase } from '@/lib/supabase';
import { toAppError } from '@/lib/errors';
import { tr } from '@/i18n/tr';

export type Verdict = 'suclu' | 'beraat' | 'acidim';
export const VERDICTS: Verdict[] = ['suclu', 'beraat', 'acidim'];
export type CourtCase = {
  id: string;
  /** Katılımcı id'leri */
  accuser: string;
  accused: string;
  charge: string;
  closes_at: string;
  open: boolean;
  role: 'accuser' | 'accused' | 'jury';
  can_delete: boolean;
  defense: string | null;
  defense_state: 'waiting' | 'running' | 'given' | 'missed';
  defense_left: number | null;
  votes: number;
  mine: Verdict | null;
  /** Dava kapanana kadar null. */
  tally: Record<Verdict, number> | null;
  verdict: Verdict | null;
};

export async function fetchCourt(matchId: string): Promise<CourtCase[]> {
  const { data, error } = await supabase.rpc('match_court', { p_match: matchId });
  if (error) throw error;
  return data as unknown as CourtCase[];
}
export async function openCase(matchId: string, accused: string, charge: string) {
  const { error } = await supabase.rpc('open_case', { p_match: matchId, p_accused: accused, p_charge: charge });
  if (error) throw toAppError(error, tr.court.errors);
}
/** Savunma süresini başlatır; kalan saniye. */
export async function startDefense(caseId: string): Promise<number> {
  const { data, error } = await supabase.rpc('start_defense', { p_case: caseId });
  if (error) throw toAppError(error, tr.court.errors);
  return data;
}
export async function submitDefense(caseId: string, text: string) {
  const { error } = await supabase.rpc('submit_defense', { p_case: caseId, p_text: text });
  if (error) throw toAppError(error, tr.court.errors);
}
export async function voteCase(caseId: string, verdict: Verdict) {
  const { error } = await supabase.rpc('vote_case', { p_case: caseId, p_verdict: verdict });
  if (error) throw toAppError(error, tr.court.errors);
}
export async function deleteCase(caseId: string) {
  const { error } = await supabase.rpc('delete_case', { p_case: caseId });
  if (error) throw toAppError(error, tr.court.errors);
}
