import { questions } from './questions.ts';

export type Option = 'A' | 'B' | 'C' | 'D';

export type Attempt = {
  question_id: string;
  knowledge_point: (typeof questions)[number]['knowledge_point'];
  step_index: number;
  selected_option: Option;
  is_correct: boolean;
  response_time_ms: number;
  used_hint: boolean;
  option_change_count: number;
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
  roundStartIndex: number;
  attempts: Attempt[];
};

export type EditQuestion =
  | { type: 'select'; option: Option }
  | { type: 'toggleHint' }
  | { type: 'resume'; pausedFor: number };

export type PracticeAction = EditQuestion
  | { type: 'submit' | 'next' | 'restart'; now: number };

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
    roundStartIndex: 0,
    attempts: [],
  };
}

export function reducePractice(state: Practice, action: PracticeAction): Practice {
  const question = questions[state.questionIndex];
  if (!question) {
    if (action.type !== 'restart') return state;
    return {
      ...startPractice(action.now),
      roundStartIndex: state.attempts.length,
      attempts: state.attempts,
    };
  }

  const submitted = state.attempts.length > state.roundStartIndex + state.questionIndex;
  if (action.type === 'next' && submitted) {
    return {
      ...startPractice(action.now),
      questionIndex: state.questionIndex + 1,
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
      const stepIndex = state.questionIndex + 1;
      const attempt: Attempt = {
        question_id: `probability-${stepIndex}`,
        knowledge_point: question.knowledge_point,
        step_index: stepIndex,
        selected_option: state.selectedOption,
        is_correct: state.selectedOption === question.correct_option,
        response_time_ms: Math.round(action.now - state.startedAt),
        used_hint: state.usedHint,
        option_change_count: state.optionChanges,
      };
      return { ...state, attempts: [...state.attempts, attempt] };
    }
    default:
      return state;
  }
}
