export const tr = {
  common: {
    save: 'Kaydet',
    cancel: 'Vazgeç',
    error: 'Bir şeyler ters gitti. Tekrar dene.',
    loading: 'Yükleniyor…',
  },
  auth: {
    title: 'Halısaha',
    subtitle: 'Maçını kur, golleri say, kim iyi oynadı puanla.',
    apple: 'Apple ile devam et',
    google: 'Google ile devam et',
    failed: 'Giriş yapılamadı. Tekrar dene.',
    signOut: 'Çıkış yap',
  },
  profile: {
    setupTitle: 'Profilini oluştur',
    nameLabel: 'Adın',
    namePlaceholder: 'Arkadaşlarının seni tanıdığı ad',
    nameRequired: 'Ad boş olamaz.',
    nameTooLong: 'Ad en fazla 30 karakter olabilir.',
    positionLabel: 'Tercih ettiğin mevki',
    positions: { gk: 'Kaleci', def: 'Defans', mid: 'Orta saha', fwd: 'Forvet' },
  },
} as const;
