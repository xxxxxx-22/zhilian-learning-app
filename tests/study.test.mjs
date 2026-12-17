import assert from 'node:assert/strict';
import test from 'node:test';
import { formulaGuideList, formulaGuides } from '../src/formulas.ts';
import { summarizeAttempts } from '../src/learning.ts';
import {
  buildReviewItems,
  defaultStudyData,
  getBookmarkedQuestions,
  getMistakeSummary,
  loadStudyData,
  reduceDrill,
  saveStudyData,
  startDrill,
  toggleId,
  updateMasteredIds,
} from '../src/study.ts';

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: async key => data.get(key) ?? null,
    setItem: async (key, value) => { data.set(key, value); },
    removeItem: async key => { data.delete(key); },
  };
}

test('summarizeAttempts computes streaks, hint/change rates, timeline, and weakest KP', () => {
  const attempts = [
    { question_id: 'probability-1', knowledge_point: 'classical_prob', step_index: 1, selected_option: 'A', is_correct: false, response_time_ms: 4000, used_hint: true, option_change_count: 1 },
    { question_id: 'probability-4', knowledge_point: 'conditional_prob', step_index: 2, selected_option: 'C', is_correct: true, response_time_ms: 2000, used_hint: false, option_change_count: 0 },
    { question_id: 'probability-5', knowledge_point: 'conditional_prob', step_index: 3, selected_option: 'C', is_correct: true, response_time_ms: 2000, used_hint: false, option_change_count: 0 },
    { question_id: 'probability-7', knowledge_point: 'independence', step_index: 4, selected_option: 'A', is_correct: false, response_time_ms: 3000, used_hint: false, option_change_count: 2 },
    { question_id: 'probability-2', knowledge_point: 'classical_prob', step_index: 5, selected_option: 'B', is_correct: true, response_time_ms: 1000, used_hint: true, option_change_count: 0 },
  ];
  const summary = summarizeAttempts(attempts);
  assert.equal(summary.hintRate, 2 / 5);
  assert.equal(summary.optionChangeRate, 2 / 5);
  assert.equal(summary.currentStreak, 1);
  assert.equal(summary.bestStreak, 2);
  assert.deepEqual(summary.recentTimeline, [false, true, true, false, true]);
  assert.equal(summary.weakestKnowledgePoint?.id, 'independence');
  assert.equal(summary.weakestKnowledgePoint?.accuracy, 0);
});

test('formulaGuides covers all 4 knowledge points with formulas, pitfalls, and examples', () => {
  assert.equal(formulaGuideList.length, 4);
  for (const kp of ['classical_prob', 'conditional_prob', 'independence', 'expectation_variance']) {
    const guide = formulaGuides[kp];
    assert.ok(guide.formulas.length >= 3);
    assert.ok(guide.pitfalls.length >= 2);
    assert.ok(guide.example.prompt && guide.example.solution);
  }
});

test('review items, mistake notebook mastery, and bookmarks work for offline and online attempts', () => {
  const offlineWrong = {
    question_id: 'probability-1',
    knowledge_point: 'classical_prob',
    step_index: 1,
    selected_option: 'A',
    is_correct: false,
    response_time_ms: 5000,
    used_hint: true,
    option_change_count: 1,
  };
  const onlineRight = {
    session_id: 'sess-1',
    question_id: 'q12345678901234',
    knowledge_point: 'conditional_prob',
    step_index: 1,
    selected_option: 'C',
    is_correct: true,
    response_time_ms: 3000,
    used_hint: false,
    option_change_count: 0,
    predicted_prob: 0.72,
    decision_reason: 'model_optimal_zone',
    mode: 'model_active',
    difficulty_level: 2,
    stem: 'Online stem',
    options: { A: '1', B: '2', C: '3', D: '4' },
    correct_option: 'C',
    hint_text: 'Hint',
    explanation: 'Explained',
  };

  const items = buildReviewItems([offlineWrong, onlineRight]);
  assert.equal(items.length, 2);
  assert.equal(items[0].question_id, 'q12345678901234');
  assert.equal(items[1].correct_option, 'B');

  const initialMistakes = getMistakeSummary(items, []);
  assert.equal(initialMistakes.allMistakes.length, 1);
  assert.equal(initialMistakes.pendingMistakes.length, 1);
  assert.equal(initialMistakes.masteredCount, 0);

  const afterDrill = getMistakeSummary(items, ['probability-1']);
  assert.equal(afterDrill.pendingMistakes.length, 0);
  assert.equal(afterDrill.masteredCount, 1);
  assert.equal(afterDrill.allMistakes[0].mastered, true);

  const bookmarks = toggleId([], 'probability-1');
  assert.deepEqual(bookmarks, ['probability-1']);
  assert.equal(getBookmarkedQuestions(items, bookmarks).length, 1);
  assert.deepEqual(toggleId(bookmarks, 'probability-1'), []);
});

test('local drill reducer tracks selection, hints, pause resume, submission, and completion', () => {
  const items = buildReviewItems([
    {
      question_id: 'probability-1',
      knowledge_point: 'classical_prob',
      step_index: 1,
      selected_option: 'A',
      is_correct: false,
      response_time_ms: 5000,
      used_hint: false,
      option_change_count: 0,
    },
  ]);

  let drill = startDrill(items, 100);
  drill = reduceDrill(drill, { type: 'select', option: 'B' });
  drill = reduceDrill(drill, { type: 'toggleHint' });
  drill = reduceDrill(drill, { type: 'resume', pausedFor: 500 });
  drill = reduceDrill(drill, { type: 'submit', now: 2600 });

  assert.equal(drill.submitted?.is_correct, true);
  assert.equal(drill.submitted?.response_time_ms, 2000);
  assert.deepEqual(drill.results, [{ question_id: 'probability-1', is_correct: true }]);

  drill = reduceDrill(drill, { type: 'next', now: 3000 });
  assert.equal(drill.index, 1);
  assert.equal(drill.submitted, null);
});

test('study data persists safely per scope and falls back cleanly on corrupt JSON', async () => {
  const storage = memoryStorage({ 'zhilian.study.v1:corrupt': '{bad' });
  assert.deepEqual(await loadStudyData(storage, 'corrupt'), defaultStudyData());

  const custom = {
    bookmarks: ['probability-1'],
    masteredIds: ['probability-2'],
    preferences: { showTimer: false, haptics: true },
  };
  await saveStudyData(storage, 'offline', custom);
  assert.deepEqual(await loadStudyData(storage, 'offline'), custom);
});

test('highConfWrongCount matches deduplicated latest mistakes and updateMasteredIds clears subsequent misses', () => {
  const items = buildReviewItems([
    {
      question_id: 'probability-1', knowledge_point: 'classical_prob', step_index: 1,
      selected_option: 'A', is_correct: false, response_time_ms: 2000, used_hint: false,
      option_change_count: 0, confidence: 'sure',
    },
    {
      question_id: 'probability-1', knowledge_point: 'classical_prob', step_index: 2,
      selected_option: 'A', is_correct: false, response_time_ms: 2000, used_hint: false,
      option_change_count: 0, confidence: 'unsure',
    },
  ]);
  // Latest attempt is unsure-wrong, so deduplicated review count must be 0 (not 1).
  assert.equal(getMistakeSummary(items, []).highConfWrongCount, 0);

  const mastered = updateMasteredIds([], ['probability-1'], []);
  assert.deepEqual(mastered, ['probability-1']);
  assert.equal(updateMasteredIds(mastered, ['probability-1'], []), mastered);
  const afterMiss = updateMasteredIds(mastered, [], ['probability-1']);
  assert.deepEqual(afterMiss, []);
});
