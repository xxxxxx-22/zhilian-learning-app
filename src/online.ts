import { useRef, useState } from 'react';
import { editQuestionInput, startQuestionInput, type Attempt, type EditQuestion, type Option, type QuestionInput } from './practice.ts';

export const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '') ?? '';

export type QuestionView = {
  stem: string;
  knowledge_point: Attempt['knowledge_point'];
  difficulty_level: 1 | 2;
  options: Record<Option, string>;
  hint_text: string;
};

export type Mode = 'collect_only' | 'cold_start' | 'model_active';

type Prediction = {
  predicted_prob: number | null;
  decision_reason: string;
  mode: Mode;
};

export type OnlineAttempt = Attempt & Prediction & { session_id: string };

export type NextQuestion = Prediction & {
  question: (QuestionView & { id: string }) | null;
  step_index: number;
  candidates: {
    question_id: string;
    knowledge_point: Attempt['knowledge_point'];
    difficulty_level: 1 | 2;
    predicted_prob: number | null;
  }[];
};

export type Feedback = {
  attempt: Attempt;
  correct_option: Option;
  explanation: string;
};

type OnlineFeedback = Feedback & { attempt: OnlineAttempt };
type Account = { token: string; name: string };
type Session = { session_id: string; mode: Mode; total: number; next: NextQuestion };
type History = { name: string; attempts: OnlineAttempt[] };
type Submission = Pick<Attempt, 'step_index' | 'question_id' | 'selected_option' | 'response_time_ms' | 'used_hint' | 'option_change_count'>;

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function createApi(baseUrl: string) {
  async function request<T>(path: string, method: 'GET' | 'POST', token?: string, body?: object): Promise<T> {
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 12000);
    try {
      const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers: {
          Accept: 'application/json',
          ...(body && { 'Content-Type': 'application/json' }),
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: body && JSON.stringify(body),
        signal: abort.signal,
      });
      const value = await response.json().catch(() => null);
      if (!response.ok) {
        const message = typeof value?.detail === 'string' ? value.detail : '练习服务暂时无法处理请求，请重试。';
        throw new ApiError(message, response.status);
      }
      if (value === null) throw new ApiError('练习服务返回了空结果，请重试。', response.status);
      return value as T;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError('无法连接练习服务，请检查网络后重试。', 0);
    } finally {
      clearTimeout(timer);
    }
  }

  function sessionPath(id: string) {
    return `/api/sessions/${encodeURIComponent(id)}`;
  }

  return {
    login: (code: string) => request<Account>('/api/login', 'POST', undefined, { code }),
    session: (token: string) => request<Session>('/api/sessions', 'POST', token),
    next: (token: string, id: string) => request<NextQuestion>(`${sessionPath(id)}/next`, 'GET', token),
    submit: (token: string, id: string, body: Submission) => request<OnlineFeedback>(`${sessionPath(id)}/submit`, 'POST', token, body),
    history: (token: string) => request<History>('/api/history', 'GET', token),
  };
}

export function buildSubmission(next: NextQuestion, input: QuestionInput, now: number): Submission | null {
  if (!next.question || !input.selectedOption) return null;
  return {
    step_index: next.step_index,
    question_id: next.question.id,
    selected_option: input.selectedOption,
    response_time_ms: Math.max(0, Math.round(now - input.startedAt)),
    used_hint: input.usedHint,
    option_change_count: input.optionChanges,
  };
}

export function recordAttempt(history: OnlineAttempt[], attempt: OnlineAttempt): OnlineAttempt[] {
  if (history.some(record => record.session_id === attempt.session_id && record.step_index === attempt.step_index)) return history;
  return [...history, attempt];
}

export function latestPredictions(attempts: readonly OnlineAttempt[]) {
  const byPoint = new Map<Attempt['knowledge_point'], OnlineAttempt>();
  for (const attempt of attempts) {
    if (attempt.predicted_prob !== null) byPoint.set(attempt.knowledge_point, attempt);
  }
  return [...byPoint.values()];
}

const api = createApi(apiUrl);
type OnlineScreen = 'entry' | 'home' | 'practice' | 'overview';

type Round = Session & {
  input: QuestionInput;
  feedback: OnlineFeedback | null;
  submission: Submission | null;
  stale?: boolean;
};

export function useOnlinePractice() {
  const [screen, setScreen] = useState<OnlineScreen>('entry');
  const [account, setAccount] = useState<Account | null>(null);
  const [round, setRound] = useState<Round | null>(null);
  const [history, setHistory] = useState<OnlineAttempt[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const busyRef = useRef(false);
  const pausedAt = useRef<number | null>(null);
  const overviewBack = useRef<'home' | 'practice'>('home');

  function signOut() {
    setScreen('entry');
    setAccount(null);
    setRound(null);
    setHistory([]);
    pausedAt.current = null;
    overviewBack.current = 'home';
  }

  async function run(work: () => Promise<void>, onError?: (error: unknown) => void) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError('');
    try {
      await work();
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 401 && account) {
        signOut();
        setError('登录已过期，请重新输入练习码。');
      } else {
        onError?.(failure);
        setError(failure instanceof ApiError ? failure.message : '操作暂时无法完成，请重试。');
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  function openScreen(next: OnlineScreen) {
    const now = performance.now();
    if (screen === 'practice' && next !== 'practice') pausedAt.current = now;
    if (next === 'practice' && pausedAt.current !== null) {
      const pausedFor = now - pausedAt.current;
      setRound(current => current && !current.submission ? {
        ...current, input: editQuestionInput(current.input, { type: 'resume', pausedFor }),
      } : current);
      pausedAt.current = null;
    }
    setError('');
    setScreen(next);
  }

  function signIn(code: string) {
    return run(async () => {
      const signedIn = await api.login(code.trim());
      const recent = await api.history(signedIn.token);
      setAccount(signedIn);
      setHistory(recent.attempts);
      openScreen('home');
    });
  }

  function startRound(token: string) {
    return run(async () => {
      const session = await api.session(token);
      setRound({ ...session, input: startQuestionInput(performance.now()), feedback: null, submission: null });
      pausedAt.current = null;
      openScreen('practice');
    });
  }

  function openPractice() {
    if (!account || busyRef.current) return;
    if (round) openScreen('practice');
    else void startRound(account.token);
  }

  function refreshHistory() {
    if (!account) return;
    const { token } = account;
    return run(async () => {
      const recent = await api.history(token);
      setHistory(recent.attempts);
    });
  }

  function openOverview() {
    if (!account || busyRef.current) return;
    overviewBack.current = screen === 'practice' ? 'practice' : 'home';
    openScreen('overview');
    void refreshHistory();
  }

  function editAnswer(action: EditQuestion) {
    if (busyRef.current) return;
    setRound(current => current && !current.submission ? {
      ...current, input: editQuestionInput(current.input, action),
    } : current);
  }

  function advance() {
    if (!account || !round || busyRef.current) return;
    const { token } = account;
    if (!round.next.question) {
      void startRound(token);
      return;
    }
    if (round.feedback || round.stale) {
      void run(async () => {
        const next = await api.next(token, round.session_id);
        if (round.stale || next.step_index > round.next.step_index + 1) {
          const recent = await api.history(token);
          setHistory(recent.attempts);
        }
        setRound({ ...round, next, input: startQuestionInput(performance.now()), feedback: null, submission: null, stale: false });
      });
      return;
    }
    const submission = round.submission ?? buildSubmission(round.next, round.input, performance.now());
    if (!submission) return;
    setRound({ ...round, submission });
    void run(async () => {
      const feedback = await api.submit(token, round.session_id, submission);
      setHistory(records => recordAttempt(records, feedback.attempt));
      setRound({ ...round, submission, feedback });
    }, failure => {
      if (failure instanceof ApiError && failure.status === 409) setRound({ ...round, submission, stale: true });
    });
  }

  function back() {
    if (screen === 'entry') return false;
    if (busyRef.current) return true;
    if (screen === 'home') {
      signOut();
      setError('');
    } else {
      openScreen(screen === 'overview' ? overviewBack.current : 'home');
    }
    return true;
  }

  return { screen, account, round, history, busy, error, overviewBack: overviewBack.current, signIn, openPractice, openOverview, refreshHistory, editAnswer, advance, back };
}
