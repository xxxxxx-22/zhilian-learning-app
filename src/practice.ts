import { findOfflineFollowup, findOfflineFollowupByCode, questions, type OfflineItemRole, type OfflineQuestion } from './questions.ts';

export type Option = 'A' | 'B' | 'C' | 'D';
export type Confidence = 'guess' | 'unsure' | 'sure';
export type ItemRole = OfflineItemRole;

export type Attempt = {
  question_id: string;
  knowledge_point: (typeof questions)[number]['knowledge_point'];
  step_index: number;
  selected_option: Option;
  is_correct: boolean;
  response_time_ms: number;
  used_hint: boolean;
  option_change_count: number;
  confidence?: Confidence | null;
  item_role?: ItemRole;
  anchor_question_id?: string | null;
};

export type QuestionInput = {
  startedAt: number;
  selectedOption: Option | null;
  hintOpen: boolean;
  usedHint: boolean;
  optionChanges: number;
};

export type Practice = QuestionInput & {
  questionIndex: number;
  followupCount: number;
  activeFollowupCode: string | null;
  roundStartIndex: number;
  attempts: Attempt[];
};

export type EditQuestion =
  | { type: 'select'; option: Option }
  | { type: 'toggleHint' }
  | { type: 'resume'; pausedFor: number };

export type PracticeAction = EditQuestion
  | { type: 'submit'; now: number; confidence?: Confidence | null }
  | { type: 'next' | 'restart'; now: number };

export function startQuestionInput(startedAt: number): QuestionInput {
  return {
    startedAt,
    selectedOption: null,
    hintOpen: false,
    usedHint: false,
    optionChanges: 0,
  };
}

export function editQuestionInput<T extends QuestionInput>(state: T, action: EditQuestion): T {
  switch (action.type) {
    case 'resume':
      return { ...state, startedAt: state.startedAt + action.pausedFor };
    case 'select':
      if (action.option === state.selectedOption) return state;
      return {
        ...state,
        selectedOption: action.option,
        optionChanges: state.optionChanges + (state.selectedOption ? 1 : 0),
      };
    case 'toggleHint':
      return { ...state, hintOpen: !state.hintOpen, usedHint: true };
  }
}

export function startPractice(startedAt: number): Practice {
  return {
    ...startQuestionInput(startedAt),
    questionIndex: 0,
    followupCount: 0,
    activeFollowupCode: null,
    roundStartIndex: 0,
    attempts: [],
  };
}

export function getCurrentOfflineQuestion(state: Practice): OfflineQuestion | null {
  if (state.activeFollowupCode) return findOfflineFollowupByCode(state.activeFollowupCode);
  return questions[state.questionIndex] ?? null;
}

export function getNextOfflineFollowup(question: OfflineQuestion, attempt: Attempt): OfflineQuestion | null {
  if (question.item_role !== 'base' || !attempt.is_correct || attempt.step_index < 5 || !attempt.confidence) return null;
  const want: 'variant' | 'probe' = attempt.confidence === 'sure' ? 'probe' : 'variant';
  return findOfflineFollowup(question.code, want);
}

export function reducePractice(state: Practice, action: PracticeAction): Practice {
  const question = getCurrentOfflineQuestion(state);
  if (!question) {
    if (action.type !== 'restart') return state;
    return {
      ...startPractice(action.now),
      roundStartIndex: state.attempts.length,
      attempts: state.attempts,
    };
  }

  const slotIndex = state.questionIndex + state.followupCount;
  const submitted = state.attempts.length > state.roundStartIndex + slotIndex;
  if (action.type === 'next' && submitted) {
    const lastAttempt = state.attempts[state.attempts.length - 1];
    const followup = lastAttempt ? getNextOfflineFollowup(question, lastAttempt) : null;
    if (followup) {
      return {
        ...startPractice(action.now),
        questionIndex: state.questionIndex,
        followupCount: state.followupCount + 1,
        activeFollowupCode: followup.code,
        roundStartIndex: state.roundStartIndex,
        attempts: state.attempts,
      };
    }
    return {
      ...startPractice(action.now),
      questionIndex: state.questionIndex + 1,
      followupCount: state.followupCount,
      activeFollowupCode: null,
      roundStartIndex: state.roundStartIndex,
      attempts: state.attempts,
    };
  }
  if (submitted) return state;

  switch (action.type) {
    case 'resume':
    case 'select':
    case 'toggleHint':
      return editQuestionInput(state, action);
    case 'submit': {
      if (!state.selectedOption) return state;
      const stepIndex = slotIndex + 1;
      const isFollowup = question.item_role !== 'base';
      const attempt: Attempt = {
        question_id: isFollowup ? question.code : `probability-${state.questionIndex + 1}`,
        knowledge_point: question.knowledge_point,
        step_index: stepIndex,
        selected_option: state.selectedOption,
        is_correct: state.selectedOption === question.correct_option,
        response_time_ms: Math.round(action.now - state.startedAt),
        used_hint: state.usedHint,
        option_change_count: state.optionChanges,
        confidence: action.confidence ?? null,
        item_role: question.item_role,
        anchor_question_id: isFollowup ? `probability-${state.questionIndex + 1}` : null,
      };
      return { ...state, attempts: [...state.attempts, attempt] };
    }
    default:
      return state;
  }
}
