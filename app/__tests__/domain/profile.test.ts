import { validateProfile } from '@/domain/profile';

describe('validateProfile', () => {
  test('boş (yalnız boşluk) ad reddedilir', () => {
    expect(validateProfile({ displayName: '  ', position: null })).toEqual({ ok: false, errors: { displayName: 'required' } });
  });
  test('30 karakterden uzun ad reddedilir', () => {
    expect(validateProfile({ displayName: 'a'.repeat(31), position: 'mid' })).toEqual({ ok: false, errors: { displayName: 'too_long' } });
  });
  test('geçerli ad kabul edilir', () => {
    expect(validateProfile({ displayName: 'Görkem', position: null })).toEqual({ ok: true });
  });
  test('baştaki/sondaki boşluk sayılmaz', () => {
    expect(validateProfile({ displayName: ` ${'a'.repeat(30)} `, position: null })).toEqual({ ok: true });
  });
});
