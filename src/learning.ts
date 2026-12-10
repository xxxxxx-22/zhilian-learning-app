import type { Attempt } from './practice.ts';

export type KnowledgePoint = Attempt['knowledge_point'];

export const knowledgeNames: Record<KnowledgePoint, string> = {
  classical_prob: '古典概型与事件运算',
  conditional_prob: '条件概率与乘法公式',
  independence: '事件独立性与互斥辨析',
  expectation_variance: '期望与方差性质',
};

function accuracy(attempts: readonly Attempt[]) {
  if (!attempts.length) return null;
  return attempts.filter(({ is_correct }) => is_correct).length / attempts.length;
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
    return { id, name, count: rows.length, accuracy: accuracy(rows) };
  });

  const imperfect = knowledgePoints.filter(
    (kp): kp is { id: KnowledgePoint; name: string; count: number; accuracy: number } =>
      kp.count > 0 && kp.accuracy !== null && kp.accuracy < 1,
  );
  imperfect.sort((a, b) => (a.accuracy !== b.accuracy ? a.accuracy - b.accuracy : b.count - a.count));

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
    knowledgePoints: knowledgePoints.map(({ name, count: kpCount, accuracy: kpAccuracy }) => ({
      name,
      count: kpCount,
      accuracy: kpAccuracy,
    })),
  };
}
