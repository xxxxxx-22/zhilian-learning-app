import type { Attempt, Confidence } from './practice.ts';

export type KnowledgePoint = Attempt['knowledge_point'];

export type RoleStats = {
  count: number;
  correct: number;
  accuracy: number | null;
};

export type RoleBreakdown = Record<'base' | 'variant' | 'probe', RoleStats>;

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

function makeRoleStats(count: number, correct: number): RoleStats {
  return { count, correct, accuracy: count ? correct / count : null };
}

export type TrailStep = { base: Attempt; followup?: Attempt };

export function buildTrail(attempts: readonly Attempt[]): TrailStep[] {
  const steps: TrailStep[] = [];
  const start = attempts.findLastIndex(row => row.step_index === 1);
  for (const row of attempts.slice(Math.max(0, start))) {
    if (row.item_role === 'variant' || row.item_role === 'probe') {
      const last = steps.at(-1);
      if (last && last.base.step_index + 1 === row.step_index &&
          (!row.anchor_question_id || row.anchor_question_id === last.base.question_id)) {
        last.followup = row;
      }
    } else {
      steps.push({ base: row });
    }
  }
  return steps;
}

export function summarizeByRole(rows: readonly Attempt[]): RoleBreakdown {
  const counts = { base: 0, variant: 0, probe: 0 };
  const correct = { base: 0, variant: 0, probe: 0 };
  for (const row of rows) {
    const role = row.item_role === 'variant' || row.item_role === 'probe' ? row.item_role : 'base';
    counts[role] += 1;
    if (row.is_correct) correct[role] += 1;
  }
  return {
    base: makeRoleStats(counts.base, correct.base),
    variant: makeRoleStats(counts.variant, correct.variant),
    probe: makeRoleStats(counts.probe, correct.probe),
  };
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
    const byRole = summarizeByRole(rows);
    return {
      id,
      name,
      count: rows.length,
      accuracy: accuracy(rows),
      baseCount: byRole.base.count,
      baseCorrectCount: byRole.base.correct,
      baseAccuracy: byRole.base.accuracy,
      byRole,
      ...confidenceCounts(rows),
    };
  });

  const imperfect = knowledgePoints.filter(kp => {
    const score = kp.baseAccuracy ?? kp.accuracy;
    return kp.count > 0 && score !== null && score < 1;
  });
  imperfect.sort((a, b) => {
    const sa = a.baseAccuracy ?? a.accuracy ?? 1;
    const sb = b.baseAccuracy ?? b.accuracy ?? 1;
    if (sa !== sb) return sa - sb;
    return (b.baseCount || b.count) - (a.baseCount || a.count);
  });
  const totals = confidenceCounts(attempts);
  const byRole = summarizeByRole(attempts);
  const base = attempts.filter(row => (row.item_role ?? 'base') === 'base');
  const baseTrend: number[] = [];
  let hits = byRole.base.correct;
  for (let i = base.length; i > 0 && baseTrend.length < 12; i--) {
    baseTrend.unshift(hits / i);
    if (base[i - 1].is_correct) hits--;
  }
  function atConfidence(tier: Confidence) {
    const rows = base.filter(row => row.confidence === tier);
    return makeRoleStats(rows.length, rows.filter(row => row.is_correct).length);
  }

  return {
    count,
    accuracy: accuracy(attempts),
    baseCount: byRole.base.count,
    baseCorrectCount: byRole.base.correct,
    baseAccuracy: byRole.base.accuracy,
    baseTrend,
    byConfidence: { guess: atConfidence('guess'), unsure: atConfidence('unsure'), sure: atConfidence('sure') },
    byRole,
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
