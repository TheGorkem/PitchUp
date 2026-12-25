import { captainSide, saveMyTeam, setCaptains } from '@/api/captains';
import { supabase } from '@/lib/supabase';
import { tr } from '@/i18n/tr';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn(async () => ({ error: null })) } }));
const rpc = supabase.rpc as jest.Mock;

test('kaptanlar sunucuya gönderilir', async () => {
  await setCaptains('m1', { A: 'p1', B: null });
  expect(rpc).toHaveBeenCalledWith('set_captains', { p_match: 'm1', p_captain_a: 'p1', p_captain_b: null });
});

test('kaptan kendi dizilişini gönderir, sunucu hatası Türkçe mesaja çevrilir', async () => {
  await saveMyTeam('m1', 'custom', [{ participant_id: 'p1', slot: 'gk' }]);
  expect(rpc).toHaveBeenLastCalledWith('save_my_team', { p_match: 'm1', p_formation: 'custom', p_slots: [{ participant_id: 'p1', slot: 'gk' }] });
  rpc.mockResolvedValueOnce({ error: { message: 'not_in_team' } });
  await expect(saveMyTeam('m1', '2-1', [])).rejects.toThrow(tr.captain.notInTeam);
});

test('captainSide kullanıcının kaptanı olduğu takımı bulur', () => {
  const match = { captain_a: 'p1', captain_b: 'p5' };
  const parts = [
    { id: 'p1', user_id: 'u1', team: 'A' as const },
    { id: 'p5', user_id: 'u5', team: 'B' as const },
    { id: 'p2', user_id: 'u2', team: 'A' as const },
  ];
  expect(captainSide(match, parts, 'u1')).toBe('A');
  expect(captainSide(match, parts, 'u5')).toBe('B');
  expect(captainSide(match, parts, 'u2')).toBeNull();
  expect(captainSide(match, parts, undefined)).toBeNull();
  // Yönetici kaptanı öbür takıma aldıysa kaptanlık geçersiz
  expect(captainSide(match, [{ id: 'p1', user_id: 'u1', team: 'B' as const }], 'u1')).toBeNull();
});
