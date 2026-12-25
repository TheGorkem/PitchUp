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

describe('lakap ve forma numarası', () => {
  test('forma numarası 1–99 arası tam sayı olmalı', () => {
    expect(validateProfile({ displayName: 'Ali', position: null, shirtNumber: 0 })).toEqual({ ok: false, errors: { shirtNumber: 'range' } });
    expect(validateProfile({ displayName: 'Ali', position: null, shirtNumber: 100 })).toEqual({ ok: false, errors: { shirtNumber: 'range' } });
    expect(validateProfile({ displayName: 'Ali', position: null, shirtNumber: 7.5 })).toEqual({ ok: false, errors: { shirtNumber: 'range' } });
    expect(validateProfile({ displayName: 'Ali', position: null, shirtNumber: 10 })).toEqual({ ok: true });
    expect(validateProfile({ displayName: 'Ali', position: null, shirtNumber: null })).toEqual({ ok: true });
  });
  test('lakap en fazla 20 karakter', () => {
    expect(validateProfile({ displayName: 'Ali', position: null, nickname: 'x'.repeat(21) })).toEqual({ ok: false, errors: { nickname: 'too_long' } });
    expect(validateProfile({ displayName: 'Ali', position: null, nickname: ' Kartal ' })).toEqual({ ok: true });
  });
});
