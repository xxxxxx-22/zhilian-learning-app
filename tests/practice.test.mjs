import assert from 'node:assert/strict';
import test from 'node:test';
import { summarizeAttempts, summarizeByRole } from '../src/learning.ts';
import { getNextOfflineFollowup, reducePractice, startPractice } from '../src/practice.ts';
import { questions } from '../src/questions.ts';

test('records only the first valid submission, including the time, hint and option changes', () => {
  const initial = startPractice(100);
  assert.equal(reducePractice(initial, { type: 'submit', now: 200 }), initial);

  let state = initial;
  for (const action of [
    { type: 'select', option: 'B' },
    { type: 'select', option: 'B' },
    { type: 'toggleHint' },
    { type: 'toggleHint' },
    { type: 'select', option: 'A' },
    { type: 'submit', now: 2600 },
  ]) {
    state = reducePractice(state, action);
  }

  assert.deepEqual(state.attempts, [{
    question_id: 'probability-1',
    knowledge_point: 'classical_prob',
    step_index: 1,
    selected_option: 'A',
    is_correct: false,
    response_time_ms: 2500,
    used_hint: true,
    option_change_count: 1,
    confidence: null,
    item_role: 'base',
    anchor_question_id: null,
  }]);
  assert.equal(reducePractice(state, { type: 'submit', now: 5000 }), state);
  assert.equal(reducePractice(state, { type: 'select', option: 'B' }), state);

  const next = reducePractice(state, { type: 'next', now: 5000 });
  assert.deepEqual(next, { ...startPractice(5000), questionIndex: 1, attempts: state.attempts });
});

test('a new round resets progress and keeps previous attempts', () => {
  assert.equal(questions.length, 12);
  let state = startPractice(0);

  for (const [index, question] of questions.entries()) {
    assert.equal(state.questionIndex, index);
    assert.equal(reducePractice(state, { type: 'next', now: state.startedAt }), state);
    state = reducePractice(state, { type: 'select', option: question.correct_option });
    state = reducePractice(state, { type: 'submit', now: state.startedAt + 1000 });
    state = reducePractice(state, { type: 'next', now: state.startedAt + 2000 });
  }

  assert.equal(state.questionIndex, 12);
  assert.equal(state.attempts.length, 12);
  assert.ok(state.attempts.every(({ is_correct }) => is_correct));
  assert.equal(reducePractice(state, { type: 'next', now: 25000 }), state);
  let nextRound = reducePractice(state, { type: 'restart', now: 30000 });
  assert.deepEqual(nextRound, { ...startPractice(30000), roundStartIndex: 12, attempts: state.attempts });
  nextRound = reducePractice(nextRound, { type: 'select', option: 'A' });
  nextRound = reducePractice(nextRound, { type: 'submit', now: 31000 });
  assert.equal(nextRound.attempts.at(-1).step_index, 1);
  assert.equal(summarizeAttempts(nextRound.attempts).count, 13);
});

test('overview derives actual results and excludes time spent away from the practice page', () => {
  const empty = summarizeAttempts([]);
  assert.equal(empty.count, 0);
  assert.deepEqual([empty.accuracy, empty.recentAccuracy, empty.averageTimeMs], [null, null, null]);
  assert.ok(empty.knowledgePoints.every(({ count, accuracy }) => count === 0 && accuracy === null));

  let state = startPractice(0);
  for (const [index, question] of questions.slice(0, 6).entries()) {
    state = reducePractice(state, { type: 'select', option: index === 0 ? 'A' : question.correct_option });
    state = reducePractice(state, { type: 'resume', pausedFor: 10000 });
    const submitTime = state.startedAt + (index + 1) * 1000;
    state = reducePractice(state, { type: 'submit', now: submitTime });
    state = reducePractice(state, { type: 'next', now: submitTime });
  }

  const summary = summarizeAttempts(state.attempts);
  assert.equal(state.attempts[0].response_time_ms, 1000);
  assert.equal(summary.count, 6);
  assert.equal(summary.accuracy, 5 / 6);
  assert.equal(summary.recentAccuracy, 1);
  assert.equal(summary.averageTimeMs, 3500);
  assert.deepEqual(summary.knowledgePoints.map(({ count, accuracy }) => [count, accuracy]), [
    [3, 2 / 3], [3, 1], [0, null], [0, null],
  ]);
});

test('offline practice blocks follow-ups before step 5 and triggers non-chaining follow-ups from step 5', () => {
  const anchor = questions.find(q => q.code === 'prob-02');
  assert.ok(anchor);
  // Even on an anchor, step_index < 5 must not trigger a follow-up (matches online warmup).
  assert.equal(
    getNextOfflineFollowup(anchor, {
      question_id: 'probability-2', knowledge_point: 'classical_prob', step_index: 2,
      selected_option: anchor.correct_option, is_correct: true, response_time_ms: 500,
      used_hint: false, option_change_count: 0, confidence: 'sure', item_role: 'base',
    }),
    null,
  );

  let state = startPractice(0);
  // First 4 warmup items are non-anchors and trigger no follow-ups.
  for (let i = 0; i < 4; i += 1) {
    const q = questions[i];
    state = reducePractice(state, { type: 'select', option: q.correct_option });
    state = reducePractice(state, { type: 'submit', now: (i + 1) * 500, confidence: 'sure' });
    state = reducePractice(state, { type: 'next', now: (i + 1) * 500 + 50 });
    assert.equal(state.activeFollowupCode, null);
    assert.equal(state.questionIndex, i + 1);
  }

  // Step 5 (prob-02, anchor): unsure + correct -> prob-02-v
  assert.equal(questions[4].code, 'prob-02');
  state = reducePractice(state, { type: 'select', option: questions[4].correct_option });
  state = reducePractice(state, { type: 'submit', now: 3000, confidence: 'unsure' });
  state = reducePractice(state, { type: 'next', now: 3100 });
  assert.equal(state.activeFollowupCode, 'prob-02-v');
  assert.equal(state.questionIndex, 4);
  assert.equal(state.followupCount, 1);

  // Follow-up itself never chains even on sure + correct
  state = reducePractice(state, { type: 'select', option: 'B' });
  state = reducePractice(state, { type: 'submit', now: 3800, confidence: 'sure' });
  state = reducePractice(state, { type: 'next', now: 3900 });
  assert.equal(state.activeFollowupCode, null);
  assert.equal(state.questionIndex, 5);

  const summary = summarizeAttempts(state.attempts);
  assert.equal(summary.lowConfCorrectCount, 1);
  assert.equal(summary.followupTotalCount, 1);
  assert.equal(summary.followupCorrectCount, 1);
  assert.equal(summary.baseCount, 5);
  assert.equal(summary.baseAccuracy, 1);
  assert.deepEqual(summarizeByRole(state.attempts), {
    base: { count: 5, correct: 5, accuracy: 1 },
    variant: { count: 1, correct: 1, accuracy: 1 },
    probe: { count: 0, correct: 0, accuracy: null },
  });
});
