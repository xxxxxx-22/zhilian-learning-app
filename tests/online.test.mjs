import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError, buildSubmission, createApi, latestPredictions, recordAttempt } from '../src/online.ts';
import { editQuestionInput, startQuestionInput } from '../src/practice.ts';

test('online submission records only the answer and locally measured behavior', () => {
  const next = { question: { id: 'question-24' }, step_index: 4 };
  let input = startQuestionInput(100);
  assert.equal(buildSubmission(next, input, 200), null);
  for (const action of [
    { type: 'select', option: 'B' },
    { type: 'select', option: 'C' },
    { type: 'toggleHint' },
    { type: 'resume', pausedFor: 2300 },
  ]) input = editQuestionInput(input, action);

  assert.deepEqual(buildSubmission(next, input, 4000), {
    step_index: 4,
    question_id: 'question-24',
    selected_option: 'C',
    response_time_ms: 1600,
    used_hint: true,
    option_change_count: 1,
  });
});

test('history uses session and step to dedupe a replay and takes each latest model prediction', () => {
  const first = { session_id: 'session-1', step_index: 1, knowledge_point: 'classical_prob', predicted_prob: 0.25 };
  const retry = { ...first };
  const later = { ...first, session_id: 'session-2', predicted_prob: 0 };
  const withoutModel = { ...first, session_id: 'session-3', predicted_prob: null };
  const history = [first, retry, later, withoutModel].reduce(recordAttempt, []);
  assert.deepEqual(history, [first, later, withoutModel]);
  assert.deepEqual(latestPredictions(history), [later]);
});

test('API sends a bearer token after login and preserves a recoverable conflict', async context => {
  const requests = [];
  const fetchMock = context.mock.method(globalThis, 'fetch', async (url, init) => {
    requests.push({ url, ...init });
    if (url.endsWith('/login')) return Response.json({ name: '试用者', token: 'session-token' });
    return Response.json({ detail: '请重新加载当前题目。' }, { status: 409 });
  });
  const api = createApi('https://practice.invalid');
  const account = await api.login('DEMO');
  await assert.rejects(api.next(account.token, 'session/1'), error => (
    error instanceof ApiError && error.status === 409 && error.message === '请重新加载当前题目。'
  ));
  assert.equal(requests[0].headers.Authorization, undefined);
  assert.deepEqual(JSON.parse(requests[0].body), { code: 'DEMO' });
  assert.equal(requests[1].headers.Authorization, 'Bearer session-token');
  assert.equal(requests[1].url, 'https://practice.invalid/api/sessions/session%2F1/next');
  assert.equal(fetchMock.mock.callCount(), 2);
});
