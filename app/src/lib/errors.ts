import { tr } from '@/i18n/tr';

/** Kullanıcıya gösterilecek Türkçe mesajı taşıyan hata. `code` sunucunun döndürdüğü kısa koddur. */
export class AppError extends Error {
  constructor(public code: string, message: string) {
    super(message);
    this.name = 'AppError';
  }
}

/** Supabase RPC hatasını sunucu kodundan Türkçe mesaja çevirir. */
export function toAppError(err: { message?: string } | null, messages: Record<string, string>): AppError {
  const code = err?.message ?? 'unknown';
  return new AppError(code, messages[code] ?? tr.common.error);
}
