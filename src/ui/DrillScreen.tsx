import { useEffect, useRef, useState } from 'react';
import { AppState, Platform, ScrollView, StyleSheet, Text, Vibration, View } from 'react-native';
import type { Option } from '../practice';
import { reduceDrill, startDrill, type DrillState, type ReviewQuestion } from '../study';
import { GlassButton, GlassCard, GlassProgressBar, TimerPill } from './components';
import { BookmarkButton, Explanation, QuestionBody, StudyPage } from './PracticeScreen';
import { palette, space, tabularNums, type } from './tokens';

export function DrillScreen({
  items,
  bookmarks,
  showTimer = true,
  haptics = true,
  onToggleBookmark,
  onMastered,
  onMissed,
  onExit,
}: {
  items: readonly ReviewQuestion[];
  bookmarks: readonly string[];
  showTimer?: boolean;
  haptics?: boolean;
  onToggleBookmark: (questionId: string) => void;
  onMastered: (questionIds: string[]) => void;
  onMissed?: (questionIds: string[]) => void;
  onExit: () => void;
}) {
  const [state, setState] = useState<DrillState>(() => startDrill(items, performance.now()));
  const reportedCountRef = useRef(0);
  const pausedAt = useRef<number | null>(null);

  const current = state.items[state.index];
  const finished = !current;
  const total = state.items.length;
  const completed = state.results.length;
  const correctCount = state.results.filter(r => r.is_correct).length;
  const bookmarked = current ? bookmarks.includes(current.question_id) : false;

  useEffect(() => {
    if (state.results.length <= reportedCountRef.current) return;
    const latest = state.results.slice(reportedCountRef.current);
    reportedCountRef.current = state.results.length;
    const mastered = latest.filter(r => r.is_correct).map(r => r.question_id);
    const missed = latest.filter(r => !r.is_correct).map(r => r.question_id);
    if (mastered.length > 0) onMastered(mastered);
    if (missed.length > 0) onMissed?.(missed);
  }, [state.results, onMastered, onMissed]);

  useEffect(() => {
    const listener = AppState.addEventListener('change', nextState => {
      if (nextState !== 'active') {
        if (pausedAt.current === null) pausedAt.current = performance.now();
      } else if (pausedAt.current !== null) {
        const pausedFor = performance.now() - pausedAt.current;
        pausedAt.current = null;
        setState(curr => reduceDrill(curr, { type: 'resume', pausedFor }));
      }
    });
    return () => listener.remove();
  }, []);

  function selectOption(option: Option) {
    if (Platform.OS === 'android' && haptics) Vibration.vibrate(10);
    setState(curr => reduceDrill(curr, { type: 'select', option }));
  }

  function advance() {
    if (finished) {
      onExit();
      return;
    }
    if (state.submitted) {
      setState(curr => reduceDrill(curr, { type: 'next', now: performance.now() }));
      return;
    }
    if (!state.input.selectedOption) return;
    if (Platform.OS === 'android' && haptics) Vibration.vibrate(18);
    setState(curr => reduceDrill(curr, { type: 'submit', now: performance.now() }));
  }

  const needsAnswer = !finished && !state.submitted && !state.input.selectedOption;
  const ctaLabel = finished
    ? '返回错题本'
    : state.submitted
      ? state.index + 1 === total
        ? '查看巩固结果'
        : '下一题'
      : '提交答案';

  return (
    <StudyPage
      backLabel="退出巩固重练"
      onBack={onExit}
      timer={current && showTimer ? (
        <TimerPill key={state.index} startedAt={state.input.startedAt} responseTime={state.submitted?.response_time_ms} />
      ) : null}
      action={current ? (
        <BookmarkButton compact active={bookmarked} onPress={() => onToggleBookmark(current.question_id)} />
      ) : null}
      progress={<GlassProgressBar completed={completed} total={total} label="巩固重练进度" />}
      footer={(
        <>
          <Text style={styles.caption}>本地巩固 · 不计入正式作答</Text>
          <GlassButton disabled={needsAnswer} label={ctaLabel} onPress={advance} />
        </>
      )}
    >
      {current ? (
        <QuestionBody
          key={state.index}
          question={current}
          position={`重练 ${state.index + 1} / ${total}`}
          input={state.input}
          locked={Boolean(state.submitted)}
          onSelect={selectOption}
          onToggleHint={() => setState(curr => reduceDrill(curr, { type: 'toggleHint' }))}
          correctOption={state.submitted ? current.correct_option : undefined}
        >
          {state.submitted && (
            <Explanation
              correct={state.submitted.is_correct}
              title={state.submitted.is_correct ? '已攻克本题' : `仍需巩固 · 正确答案 ${current.correct_option}`}
              explanation={current.explanation}
            />
          )}
        </QuestionBody>
      ) : (
        <ScrollView contentContainerStyle={styles.completion}>
          <Text accessibilityRole="header" style={type.display}>重练完成</Text>
          <GlassCard style={styles.summary}>
            <Text style={type.subtitle}>本轮攻克</Text>
            <Text style={[styles.score, tabularNums]}>{correctCount} / {total}</Text>
            <Text style={type.body}>
              {correctCount === total ? '全部答对了！' : `还有 ${total - correctCount} 道题需要巩固。`}
              答对的题目已标记为「已攻克」。
            </Text>
          </GlassCard>
        </ScrollView>
      )}
    </StudyPage>
  );
}

const styles = StyleSheet.create({
  caption: { ...type.label, textAlign: 'center' },
  completion: { paddingVertical: space.xl, gap: space.lg },
  summary: { padding: space.lg, gap: space.sm },
  score: { ...type.display, color: palette.primary },
});
