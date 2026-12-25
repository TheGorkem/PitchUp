/** Maç sonu eğlence oylarının kategorileri ve ödül satırı. */
export type FunCategory = 'balon' | 'surpriz' | 'ayaksiz';
export const FUN_CATEGORIES: FunCategory[] = ['balon', 'surpriz', 'ayaksiz'];
export type Award = { category: FunCategory | 'mvp'; nominee_participant_id: string; votes: number };
