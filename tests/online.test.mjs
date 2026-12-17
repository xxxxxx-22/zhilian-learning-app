import assert from 'node:assert/strict';
import test from 'node:test';
import {
  STORAGE_KEYS, clearCustomServer, clearStoredAccount, isLoopbackHost, loadInitialServer, loadStoredAccount,
  normalizeServerUrl, resolveDefaultServerUrl, saveModePreference, saveServerConfig, saveStoredAccount,
} from '../src/config.ts';
import { ApiError, buildSubmission, createApi, latestPredictions, recordAttempt } from '../src/online.ts';
import { editQuestionInput, startQuestionInput } from '../src/practice.ts';

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: async key => data.get(key) ?? null,
    setItem: async (key, value) => { data.set(key, value); },
    removeItem: async key => { data.delete(key); },
  };
}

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
    confidence: null,
  });
  assert.equal(buildSubmission(next, input, 4000, 'sure')?.confidence, 'sure');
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

test('server URLs are normalized and loopback hosts are recognized', () => {
  assert.equal(normalizeServerUrl('  192.168.1.10:8000/ '), 'http://192.168.1.10:8000');
  assert.equal(normalizeServerUrl('https://practice.example.com/zhilian//'), 'https://practice.example.com/zhilian');
  assert.equal(normalizeServerUrl('   '), '');
  assert.throws(() => normalizeServerUrl('ftp://host'), /服务地址/);
  assert.throws(() => normalizeServerUrl('http://'), /服务地址/);
  assert.equal(isLoopbackHost('http://127.0.0.1:8000'), true);
  assert.equal(isLoopbackHost('localhost:8000'), true);
  assert.equal(isLoopbackHost('http://192.168.1.10:8000'), false);
  assert.equal(isLoopbackHost('https://practice.example.com'), false);
});

test('server choice and mode persist, defaulting to offline when nothing is configured', async () => {
  const storage = memoryStorage();
  assert.deepEqual(await loadInitialServer(storage, ''), { serverUrl: '', isCustom: false, mode: 'offline' });
  assert.deepEqual(await loadInitialServer(storage, 'http://10.0.2.2:8000/'), {
    serverUrl: 'http://10.0.2.2:8000', isCustom: false, mode: 'online',
  });

  assert.deepEqual(await saveServerConfig(storage, '192.168.1.10:8000', ''), {
    serverUrl: 'http://192.168.1.10:8000', isCustom: true,
  });
  assert.deepEqual(await loadInitialServer(storage, ''), {
    serverUrl: 'http://192.168.1.10:8000', isCustom: true, mode: 'online',
  });

  await saveModePreference(storage, 'offline');
  assert.equal((await loadInitialServer(storage, '')).mode, 'offline');

  assert.deepEqual(await saveServerConfig(storage, 'http://10.0.2.2:8000', 'http://10.0.2.2:8000/'), {
    serverUrl: 'http://10.0.2.2:8000', isCustom: false,
  });
  assert.equal(storage.data.has(STORAGE_KEYS.serverUrl), false);
  assert.equal(storage.data.get(STORAGE_KEYS.modePreference), 'online');
  await assert.rejects(saveServerConfig(storage, ' ', ''), /请输入服务地址/);

  await saveServerConfig(storage, 'http://192.168.1.10:8000', '');
  assert.deepEqual(await clearCustomServer(storage, ''), { serverUrl: '', isCustom: false });
  assert.equal(storage.data.has(STORAGE_KEYS.serverUrl), false);
});

test('a stored login is only restored for the server that issued it', async () => {
  const storage = memoryStorage();
  const account = { token: 'abc', name: '试用学员 01', serverUrl: 'http://192.168.1.10:8000' };
  assert.equal(await loadStoredAccount(storage, account.serverUrl), null);
  await saveStoredAccount(storage, account);
  assert.deepEqual(await loadStoredAccount(storage, account.serverUrl), account);
  assert.equal(await loadStoredAccount(storage, 'http://192.168.1.11:8000'), null);
  storage.data.set(STORAGE_KEYS.account, '{not json');
  assert.equal(await loadStoredAccount(storage, account.serverUrl), null);
  await saveStoredAccount(storage, account);
  await clearStoredAccount(storage);
  assert.equal(await loadStoredAccount(storage, account.serverUrl), null);
});

test('health probe reads the service mode without authentication', async context => {
  const fetchMock = context.mock.method(globalThis, 'fetch', async () => (
    Response.json({ status: 'ok', mode: 'auto', model_loaded: true })
  ));
  const health = await createApi('https://practice.invalid').health();
  assert.deepEqual(health, { status: 'ok', mode: 'auto', model_loaded: true });
  assert.equal(fetchMock.mock.calls[0].arguments[0], 'https://practice.invalid/api/health');
  assert.equal(fetchMock.mock.calls[0].arguments[1].headers.Authorization, undefined);
});

test('default server URL auto-detects same-origin web hosting without affecting dev server', () => {
  assert.equal(resolveDefaultServerUrl('http://10.0.2.2:8000/', 'http://47.123.3.22:8000'), 'http://10.0.2.2:8000');
  assert.equal(resolveDefaultServerUrl('', 'http://47.123.3.22:8000'), 'http://47.123.3.22:8000');
  assert.equal(resolveDefaultServerUrl('', 'http://127.0.0.1:8000'), 'http://127.0.0.1:8000');
  assert.equal(resolveDefaultServerUrl('', 'http://localhost:8081'), '');
  assert.equal(resolveDefaultServerUrl('', undefined), '');
});
