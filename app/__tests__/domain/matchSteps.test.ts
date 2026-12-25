import { currentStep, MATCH_STEPS } from '@/domain/matchSteps';

test('adımlar sırası', () => {
  expect(MATCH_STEPS).toEqual(['join', 'teams', 'score', 'approve', 'rate']);
});

test('maç aşamasına göre şu anki adım', () => {
  expect(currentStep('planned', false)).toBe(0);
  expect(currentStep('planned', true)).toBe(1);
  expect(currentStep('enterScore', true)).toBe(2);
  expect(currentStep('pending', true)).toBe(3);
  expect(currentStep('rating', true)).toBe(4);
  expect(currentStep('results', true)).toBe(5);
});
