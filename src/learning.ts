import type { Attempt } from './practice.ts';

export const knowledgeNames = {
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
  return {
    count,
    accuracy: accuracy(attempts),
    recentAccuracy: accuracy(attempts.slice(-5)),
    averageTimeMs: count ? attempts.reduce((sum, row) => sum + row.response_time_ms, 0) / count : null,
    knowledgePoints: Object.entries(knowledgeNames).map(([id, name]) => {
      const rows = attempts.filter(({ knowledge_point }) => knowledge_point === id);
      return { name, count: rows.length, accuracy: accuracy(rows) };
    }),
  };
}
