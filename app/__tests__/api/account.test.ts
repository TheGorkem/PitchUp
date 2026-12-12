import { deleteMyAccount } from '@/api/account';
import { supabase } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn(async () => ({ error: null })), auth: { signOut: jest.fn() } } }));

test('hesap silinir ve oturum kapanır', async () => {
  await deleteMyAccount();
  expect(supabase.rpc).toHaveBeenCalledWith('delete_my_account');
  expect(supabase.auth.signOut).toHaveBeenCalled();
});
