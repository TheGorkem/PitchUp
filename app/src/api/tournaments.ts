import { supabase } from '@/lib/supabase';
import type { Fixture, Format } from '@/domain/tournament';

export type TournamentSummary = { id: string; name: string; format: Format; created_at: string };
export type TournamentTeam = { id: string; idx: number; name: string; members: string[] };
export type TournamentFixture = Fixture & { id: string };
export type TournamentDetail = TournamentSummary & { group_id: string; teams: TournamentTeam[]; fixtures: TournamentFixture[] };

export async function fetchTournaments(groupId: string): Promise<TournamentSummary[]> {
  const { data, error } = await supabase.from('tournaments').select('id, name, format, created_at').eq('group_id', groupId).order('created_at', { ascending: false });
  if (error) throw error;
  return data as TournamentSummary[];
}

export async function fetchTournament(id: string): Promise<TournamentDetail> {
  const [t, teams, fx] = await Promise.all([
    supabase.from('tournaments').select('id, group_id, name, format, created_at').eq('id', id).single(),
    supabase.from('tournament_teams').select('id, idx, name, tournament_team_members(user_id)').eq('tournament_id', id).order('idx'),
    supabase.from('tournament_fixtures').select('*').eq('tournament_id', id).order('round').order('slot'),
  ]);
  for (const r of [t, teams, fx]) if (r.error) throw r.error;
  const idxOf = new Map((teams.data ?? []).map((x) => [x.id, x.idx]));
  const ix = (v: string | null) => (v ? idxOf.get(v) ?? null : null);
  return {
    ...(t.data as TournamentSummary & { group_id: string }),
    teams: (teams.data ?? []).map((x) => ({ id: x.id, idx: x.idx, name: x.name, members: x.tournament_team_members.map((m) => m.user_id) })),
    fixtures: (fx.data ?? []).map((f) => ({
      id: f.id, round: f.round, slot: f.slot, home: ix(f.home_team), away: ix(f.away_team),
      homeScore: f.home_score, awayScore: f.away_score, winner: ix(f.winner_team),
    })),
  };
}

export async function createTournament(groupId: string, name: string, format: Format, teams: { name: string; members: string[] }[], fixtures: Fixture[]) {
  const { data, error } = await supabase.rpc('create_tournament', {
    p_group: groupId, p_name: name, p_format: format, p_teams: teams,
    p_fixtures: fixtures.map(({ round, slot, home, away }) => ({ round, slot, home, away })),
  });
  if (error) throw error;
  return data as string;
}

export async function setFixtureResult(fixtureId: string, home: number, away: number, winnerTeamId: string | null) {
  const { error } = await supabase.rpc('set_fixture_result', { p_fixture: fixtureId, p_home: home, p_away: away, p_winner: winnerTeamId as string });
  if (error) throw error;
}
