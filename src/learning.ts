import type { Attempt, Confidence } from './practice.ts';

export type KnowledgePoint = Attempt['knowledge_point'];

export const knowledgeNames: Record<KnowledgePoint, string> = {
  classical_prob: '古典概型与事件运算',
  conditional_prob: '条件概率与乘法公式',
  independence: '事件独立性与互斥辨析',
  expectation_variance: '期望与方差性质',
};

export const confidenceLabels: Record<Confidence, string> = {
  guess: '纯靠猜测',
  unsure: '不太确定',
  sure: '很有把握',
};

export function isHighConfWrong(attempt: Pick<Attempt, 'confidence' | 'is_correct'>): boolean {
  return attempt.confidence === 'sure' && !attempt.is_correct;
}

export function isLowConfCorrect(attempt: Pick<Attempt, 'confidence' | 'is_correct'>): boolean {
  return (attempt.confidence === 'guess' || attempt.confidence === 'unsure') && attempt.is_correct;
}

function accuracy(attempts: readonly Attempt[]) {
  if (!attempts.length) return null;
  return attempts.filter(({ is_correct }) => is_correct).length / attempts.length;
}

function confidenceCounts(rows: readonly Attempt[]) {
  let ratedCount = 0;
  let highConfCount = 0;
  let highConfWrongCount = 0;
  let lowConfCorrectCount = 0;
  let followupTotalCount = 0;
  let followupCorrectCount = 0;
  for (const row of rows) {
    if (row.confidence === 'guess' || row.confidence === 'unsure' || row.confidence === 'sure') ratedCount += 1;
    if (row.confidence === 'sure') highConfCount += 1;
    if (isHighConfWrong(row)) highConfWrongCount += 1;
    if (isLowConfCorrect(row)) lowConfCorrectCount += 1;
    if (row.item_role === 'variant' || row.item_role === 'probe') {
      followupTotalCount += 1;
      if (row.is_correct) followupCorrectCount += 1;
    }
  }
  return { ratedCount, highConfCount, highConfWrongCount, lowConfCorrectCount, followupTotalCount, followupCorrectCount };
}

export function summarizeAttempts(attempts: readonly Attempt[]) {
  const count = attempts.length;
  let currentStreak = 0;
  let bestStreak = 0;
  let running = 0;
  for (const row of attempts) {
    if (row.is_correct) {
      running += 1;
      if (running > bestStreak) bestStreak = running;
    } else {
      running = 0;
    }
  }
  currentStreak = running;

  const knowledgePoints = (Object.entries(knowledgeNames) as [KnowledgePoint, string][]).map(([id, name]) => {
    const rows = attempts.filter(({ knowledge_point }) => knowledge_point === id);
    return { id, name, count: rows.length, accuracy: accuracy(rows), ...confidenceCounts(rows) };
  });

  const imperfect = knowledgePoints.filter(
    (kp): kp is (typeof knowledgePoints)[number] & { accuracy: number } =>
      kp.count > 0 && kp.accuracy !== null && kp.accuracy < 1,
  );
  imperfect.sort((a, b) => (a.accuracy !== b.accuracy ? a.accuracy - b.accuracy : b.count - a.count));
  const totals = confidenceCounts(attempts);

  return {
    count,
    accuracy: accuracy(attempts),
    recentAccuracy: accuracy(attempts.slice(-5)),
    averageTimeMs: count ? attempts.reduce((sum, row) => sum + row.response_time_ms, 0) / count : null,
    hintRate: count ? attempts.filter(row => row.used_hint).length / count : null,
    optionChangeRate: count ? attempts.filter(row => row.option_change_count > 0).length / count : null,
    currentStreak,
    bestStreak,
    recentTimeline: attempts.slice(-12).map(row => row.is_correct),
    weakestKnowledgePoint: imperfect[0] ?? null,
    ...totals,
    knowledgePoints,
  };
}
