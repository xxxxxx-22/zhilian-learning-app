import type { StorageAdapter } from './config.ts';
import { isHighConfWrong, type KnowledgePoint } from './learning.ts';
import type { OnlineAttempt } from './online.ts';
import {
  editQuestionInput,
  startQuestionInput,
  type Attempt,
  type Confidence,
  type EditQuestion,
  type ItemRole,
  type Option,
  type QuestionInput,
} from './practice.ts';
import { findOfflineFollowupByCode, questions } from './questions.ts';

export type ReviewQuestion = {
  question_id: string;
  knowledge_point: KnowledgePoint;
  difficulty_level: 1 | 2;
  stem: string;
  options: Record<Option, string>;
  correct_option: Option;
  hint_text: string;
  explanation: string;
};

export type ReviewItem = ReviewQuestion & {
  key: string;
  selected_option: Option;
  is_correct: boolean;
  response_time_ms: number;
  used_hint: boolean;
  option_change_count: number;
  confidence?: Confidence | null;
  item_role?: ItemRole;
  created?: string;
};

export type StudyPreferences = {
  showTimer: boolean;
  haptics: boolean;
};

export type StudyData = {
  bookmarks: string[];
  masteredIds: string[];
  preferences: StudyPreferences;
};

export type DrillState = {
  items: ReviewQuestion[];
  index: number;
  input: QuestionInput;
  submitted: {
    selected_option: Option;
    is_correct: boolean;
    response_time_ms: number;
  } | null;
  results: { question_id: string; is_correct: boolean }[];
};

export type DrillAction = EditQuestion | { type: 'submit'; now: number } | { type: 'next'; now: number };

const STUDY_KEY_PREFIX = 'zhilian.study.v1:';

export function defaultStudyData(): StudyData {
  return {
    bookmarks: [],
    masteredIds: [],
    preferences: {
      showTimer: true,
      haptics: true,
    },
  };
}

function offlineQuestionById(questionId: string): ReviewQuestion | null {
  const match = /^probability-(\d+)$/.exec(questionId);
  const q = match ? questions[Number(match[1]) - 1] : findOfflineFollowupByCode(questionId);
  if (!q) return null;
  return {
    question_id: questionId,
    knowledge_point: q.knowledge_point as KnowledgePoint,
    difficulty_level: (q.difficulty_level === 2 ? 2 : 1) as 1 | 2,
    stem: q.stem,
    options: q.options as Record<Option, string>,
    correct_option: q.correct_option as Option,
    hint_text: q.hint_text,
    explanation: q.explanation,
  };
}

function isOnlineAttempt(attempt: Attempt | OnlineAttempt): attempt is OnlineAttempt {
  return 'session_id' in attempt;
}

export function buildReviewItems(attempts: readonly (Attempt | OnlineAttempt)[]): ReviewItem[] {
  const items: ReviewItem[] = [];
  for (let i = 0; i < attempts.length; i += 1) {
    const attempt = attempts[i];
    let resolved: ReviewQuestion | null = null;
    if (isOnlineAttempt(attempt) && attempt.stem && attempt.options && attempt.correct_option) {
      resolved = {
        question_id: attempt.question_id,
        knowledge_point: attempt.knowledge_point,
        difficulty_level: attempt.difficulty_level === 2 ? 2 : 1,
        stem: attempt.stem,
        options: attempt.options,
        correct_option: attempt.correct_option,
        hint_text: attempt.hint_text ?? '',
        explanation: attempt.explanation ?? '',
      };
    } else {
      resolved = offlineQuestionById(attempt.question_id);
    }
    if (!resolved) continue;
    const key = isOnlineAttempt(attempt)
      ? `${attempt.session_id}:${attempt.step_index}:${attempt.question_id}`
      : `offline:${i}:${attempt.question_id}`;
    items.push({
      ...resolved,
      key,
      selected_option: attempt.selected_option,
      is_correct: attempt.is_correct,
      response_time_ms: attempt.response_time_ms,
      used_hint: attempt.used_hint,
      option_change_count: attempt.option_change_count,
      confidence: attempt.confidence ?? null,
      item_role: attempt.item_role ?? 'base',
      created: isOnlineAttempt(attempt) ? attempt.created : undefined,
    });
  }
  return items.reverse();
}

export function getMistakeSummary(items: readonly ReviewItem[], masteredIds: readonly string[]) {
  const masteredSet = new Set(masteredIds);
  const hadMistake = new Set<string>();
  const latestById = new Map<string, ReviewItem>();

  // `items` is newest-first: first occurrence per question_id is latest.
  for (const item of items) {
    if (!latestById.has(item.question_id)) latestById.set(item.question_id, item);
    if (!item.is_correct) hadMistake.add(item.question_id);
  }

  const allMistakes: (ReviewItem & { mastered: boolean })[] = [];
  const pendingMistakes: ReviewQuestion[] = [];
  let masteredCount = 0;

  for (const [qid, latest] of latestById.entries()) {
    if (!hadMistake.has(qid)) continue;
    const mastered = latest.is_correct || masteredSet.has(qid);
    allMistakes.push({ ...latest, mastered });
    if (mastered) {
      masteredCount += 1;
    } else {
      pendingMistakes.push({
        question_id: latest.question_id,
        knowledge_point: latest.knowledge_point,
        difficulty_level: latest.difficulty_level,
        stem: latest.stem,
        options: latest.options,
        correct_option: latest.correct_option,
        hint_text: latest.hint_text,
        explanation: latest.explanation,
      });
    }
  }

  const highConfWrongCount = allMistakes.filter(isHighConfWrong).length;
  return { allMistakes, pendingMistakes, masteredCount, highConfWrongCount };
}

export function getBookmarkedQuestions(
  items: readonly ReviewItem[],
  bookmarks: readonly string[],
): ReviewQuestion[] {
  const byId = new Map<string, ReviewQuestion>();
  for (const item of items) {
    if (!byId.has(item.question_id)) {
      byId.set(item.question_id, {
        question_id: item.question_id,
        knowledge_point: item.knowledge_point,
        difficulty_level: item.difficulty_level,
        stem: item.stem,
        options: item.options,
        correct_option: item.correct_option,
        hint_text: item.hint_text,
        explanation: item.explanation,
      });
    }
  }
  const result: ReviewQuestion[] = [];
  const seen = new Set<string>();
  for (const id of bookmarks) {
    if (seen.has(id)) continue;
    seen.add(id);
    const resolved = byId.get(id) ?? offlineQuestionById(id);
    if (resolved) result.push(resolved);
  }
  return result;
}

export function startDrill(items: readonly ReviewQuestion[], now: number): DrillState {
  return {
    items: [...items],
    index: 0,
    input: startQuestionInput(now),
    submitted: null,
    results: [],
  };
}

export function reduceDrill(state: DrillState, action: DrillAction): DrillState {
  const current = state.items[state.index];
  if (!current) return state;

  if (action.type === 'next') {
    if (!state.submitted) return state;
    return {
      ...state,
      index: state.index + 1,
      input: startQuestionInput(action.now),
      submitted: null,
    };
  }

  if (state.submitted) return state;

  if (action.type === 'submit') {
    if (!state.input.selectedOption) return state;
    const is_correct = state.input.selectedOption === current.correct_option;
    const response_time_ms = Math.max(0, Math.round(action.now - state.input.startedAt));
    return {
      ...state,
      submitted: {
        selected_option: state.input.selectedOption,
        is_correct,
        response_time_ms,
      },
      results: [...state.results, { question_id: current.question_id, is_correct }],
    };
  }

  return {
    ...state,
    input: editQuestionInput(state.input, action),
  };
}

export function toggleId(list: readonly string[], id: string): string[] {
  return list.includes(id) ? list.filter(item => item !== id) : [id, ...list];
}

export function updateMasteredIds(
  current: readonly string[],
  mastered: readonly string[],
  missed: readonly string[],
): string[] {
  const next = new Set(current);
  for (const id of mastered) next.add(id);
  for (const id of missed) next.delete(id);
  if (next.size === current.length && current.every(id => next.has(id))) return current as string[];
  return Array.from(next);
}

export async function loadStudyData(storage: StorageAdapter, scope: string): Promise<StudyData> {
  const defaults = defaultStudyData();
  try {
    const raw = await storage.getItem(`${STUDY_KEY_PREFIX}${scope}`);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    const bookmarks = Array.isArray(parsed?.bookmarks)
      ? parsed.bookmarks.filter((item: unknown): item is string => typeof item === 'string' && Boolean(item))
      : [];
    const masteredIds = Array.isArray(parsed?.masteredIds)
      ? parsed.masteredIds.filter((item: unknown): item is string => typeof item === 'string' && Boolean(item))
      : [];
    const showTimer = typeof parsed?.preferences?.showTimer === 'boolean' ? parsed.preferences.showTimer : true;
    const haptics = typeof parsed?.preferences?.haptics === 'boolean' ? parsed.preferences.haptics : true;
    return {
      bookmarks,
      masteredIds,
      preferences: { showTimer, haptics },
    };
  } catch {
    return defaults;
  }
}

export async function saveStudyData(storage: StorageAdapter, scope: string, data: StudyData): Promise<void> {
  try {
    await storage.setItem(`${STUDY_KEY_PREFIX}${scope}`, JSON.stringify(data));
  } catch {
    // Ignore storage write errors cleanly on constrained platforms.
  }
}
