import assert from 'node:assert/strict';
import test from 'node:test';
import { summarizeAttempts } from '../src/learning.ts';
import { reducePractice, startPractice } from '../src/practice.ts';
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

test('offline practice triggers non-chaining variant or probe follow-ups on anchor questions', () => {
  let state = startPractice(0);
  // Advance past prob-01 (non-anchor)
  state = reducePractice(state, { type: 'select', option: 'B' });
  state = reducePractice(state, { type: 'submit', now: 500, confidence: 'sure' });
  state = reducePractice(state, { type: 'next', now: 600 });
  assert.equal(state.questionIndex, 1);
  assert.equal(state.activeFollowupCode, null);

  // prob-02 (anchor): unsure + correct -> prob-02-v
  state = reducePractice(state, { type: 'select', option: 'B' });
  state = reducePractice(state, { type: 'submit', now: 1200, confidence: 'unsure' });
  state = reducePractice(state, { type: 'next', now: 1300 });
  assert.equal(state.activeFollowupCode, 'prob-02-v');
  assert.equal(state.questionIndex, 1);
  assert.equal(state.followupCount, 1);

  // Follow-up itself never chains even on sure + correct
  state = reducePractice(state, { type: 'select', option: 'B' });
  state = reducePractice(state, { type: 'submit', now: 2000, confidence: 'sure' });
  state = reducePractice(state, { type: 'next', now: 2100 });
  assert.equal(state.activeFollowupCode, null);
  assert.equal(state.questionIndex, 2);

  const summary = summarizeAttempts(state.attempts);
  assert.equal(summary.lowConfCorrectCount, 1);
  assert.equal(summary.followupTotalCount, 1);
  assert.equal(summary.followupCorrectCount, 1);
});
