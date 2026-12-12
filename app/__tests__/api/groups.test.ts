import { inviteUrl, joinGroup } from '@/api/groups';
import { AppError } from '@/lib/errors';
import { tr } from '@/i18n/tr';
import { supabase } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));
const rpc = supabase.rpc as unknown as jest.Mock;

test('davet linki uygulama şemasıyla üretilir', () => {
  expect(inviteUrl('AB12CD34')).toBe('halisaha://join/AB12CD34');
});

test('geçersiz kodda Türkçe mesajlı AppError fırlatılır', async () => {
  rpc.mockResolvedValueOnce({ data: null, error: { message: 'invalid_invite' } });
  await expect(joinGroup('XXXX')).rejects.toEqual(new AppError('invalid_invite', tr.groups.invalidInvite));
});

test('başarılı katılımda grup döner', async () => {
  rpc.mockResolvedValueOnce({ data: { id: 'g1', name: 'Cuma' }, error: null });
  await expect(joinGroup('AB12CD34')).resolves.toEqual({ id: 'g1', name: 'Cuma' });
  expect(rpc).toHaveBeenLastCalledWith('join_group_by_code', { p_code: 'AB12CD34' });
});
