import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { AppState, Platform, Pressable, ScrollView, StyleSheet, Text, Vibration, View } from 'react-native';
import { knowledgeNames } from '../learning';
import type { Option } from '../practice';
import { reduceDrill, startDrill, type DrillState, type ReviewQuestion } from '../study';
import {
  AnimatedReveal,
  GlassButton,
  GlassCard,
  GlassProgressBar,
  NavPill,
  StatusChip,
  TimerPill,
  TopBar,
} from './components';
import { BookmarkIcon } from './Icons';
import { dockShadow, palette, radius, space, tabularNums, touchMin, type } from './tokens';

const options: Option[] = ['A', 'B', 'C', 'D'];

export function DrillScreen({
  items,
  bookmarks,
  showTimer = true,
  haptics = true,
  onToggleBookmark,
  onMastered,
  onExit,
}: {
  items: readonly ReviewQuestion[];
  bookmarks: readonly string[];
  showTimer?: boolean;
  haptics?: boolean;
  onToggleBookmark: (questionId: string) => void;
  onMastered: (questionIds: string[]) => void;
  onExit: () => void;
}) {
  const [state, setState] = useState<DrillState>(() => startDrill(items, performance.now()));
  const reportedRef = useRef(false);
  const pausedAt = useRef<number | null>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  const current = state.items[state.index];
  const finished = !current;
  const total = state.items.length;
  const completed = state.results.length;
  const correctCount = state.results.filter(r => r.is_correct).length;
  const bookmarked = current ? bookmarks.includes(current.question_id) : false;

  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [state.index]);

  useEffect(() => {
    if (finished && !reportedRef.current) {
      reportedRef.current = true;
      const mastered = state.results.filter(r => r.is_correct).map(r => r.question_id);
      if (mastered.length > 0) onMastered(mastered);
    }
  }, [finished, state.results, onMastered]);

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
    <View style={styles.root}>
      <ScrollView ref={scroll} contentContainerStyle={styles.scrollContent}>
        <View style={styles.column}>
          <TopBar
            left={<NavPill label="‹ 退出重练" onPress={onExit} accessibilityLabel="退出巩固重练" />}
            right={(
              <View style={styles.topRight}>
                <StatusChip label="巩固重练" tone="warning" />
                {current && showTimer ? (
                  <TimerPill
                    key={state.index}
                    startedAt={state.input.startedAt}
                    responseTime={state.submitted?.response_time_ms}
                  />
                ) : null}
              </View>
            )}
          />

          <GlassCard variant="glass" style={styles.progressCard}>
            <View style={styles.progressTop}>
              <Text style={styles.progressTitle}>本地巩固模式</Text>
              <Text style={[styles.progressMeta, tabularNums]}>
                {finished ? `已完成 ${total} 题` : `第 ${state.index + 1} 题 / 共 ${total} 题`}
              </Text>
            </View>
            <GlassProgressBar completed={completed} total={total} label="巩固重练进度" />
            <Text style={type.caption}>不计入正式采集实验记录，答对的错题会自动标记为“已攻克”。</Text>
          </GlassCard>

          {current ? (
            <GlassCard variant="elevated" style={styles.questionCard}>
              <View style={styles.questionMeta}>
                <View style={styles.metaBadges}>
                  <StatusChip label={knowledgeNames[current.knowledge_point]} tone="primary" />
                  <StatusChip
                    label={current.difficulty_level === 1 ? '基础题' : '进阶题'}
                    tone={current.difficulty_level === 1 ? 'neutral' : 'info'}
                  />
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={bookmarked ? '取消收藏' : '收藏本题'}
                  onPress={() => onToggleBookmark(current.question_id)}
                  android_ripple={{ color: palette.rippleTonal, borderless: true }}
                  style={({ pressed }) => [styles.bookmarkBtn, pressed && styles.pressed]}
                >
                  <BookmarkIcon
                    color={bookmarked ? palette.primary : palette.inkMuted}
                    filled={bookmarked}
                  />
                </Pressable>
              </View>

              <Text accessibilityRole="header" style={styles.stem}>
                {current.stem}
              </Text>

              <View accessibilityRole="radiogroup" accessibilityLabel="单选题选项" style={styles.options}>
                {options.map(option => {
                  const selected = state.input.selectedOption === option;
                  const correct = Boolean(state.submitted && current.correct_option === option);
                  const wrong = Boolean(state.submitted && selected && !correct);
                  const dimmed = Boolean(state.submitted && !correct && !wrong);

                  return (
                    <Pressable
                      key={option}
                      accessibilityRole="radio"
                      aria-checked={selected}
                      disabled={Boolean(state.submitted)}
                      onPress={() => selectOption(option)}
                      android_ripple={{ color: palette.rippleTonal }}
                      style={({ pressed }) => [
                        styles.option,
                        selected && !state.submitted && styles.optionSelected,
                        correct && styles.optionCorrect,
                        wrong && styles.optionWrong,
                        dimmed && styles.optionDimmed,
                        pressed && !state.submitted && styles.pressed,
                      ]}
                    >
                      <View
                        style={[
                          styles.optionTile,
                          selected && !state.submitted && styles.optionTileSelected,
                          correct && styles.optionTileCorrect,
                          wrong && styles.optionTileWrong,
                        ]}
                      >
                        <Text
                          style={[
                            styles.optionLetter,
                            (selected || correct || wrong) && styles.optionLetterActive,
                          ]}
                        >
                          {option}
                        </Text>
                      </View>
                      <Text style={styles.optionText}>{current.options[option]}</Text>
                      {correct ? <StatusChip label="正确" tone="success" /> : null}
                      {wrong ? <StatusChip label="选错" tone="error" /> : null}
                    </Pressable>
                  );
                })}
              </View>

              {state.submitted ? (
                <AnimatedReveal
                  style={[
                    styles.feedbackBox,
                    state.submitted.is_correct ? styles.feedbackCorrect : styles.feedbackWrong,
                  ]}
                >
                  <View style={styles.feedbackHeader}>
                    <StatusChip
                      label={state.submitted.is_correct ? '已攻克本题' : '仍需巩固'}
                      tone={state.submitted.is_correct ? 'success' : 'error'}
                    />
                    {!state.submitted.is_correct ? (
                      <Text style={styles.verdictAnswer}>正确答案：{current.correct_option}</Text>
                    ) : null}
                  </View>
                  <Text style={type.body}>{current.explanation}</Text>
                </AnimatedReveal>
              ) : current.hint_text ? (
                <View style={styles.hintWrap}>
                  <Pressable
                    accessibilityRole="button"
                    aria-expanded={state.input.hintOpen}
                    onPress={() => setState(curr => reduceDrill(curr, { type: 'toggleHint' }))}
                    android_ripple={{ color: palette.rippleTonal }}
                    style={({ pressed }) => [styles.hintPill, pressed && styles.pressed]}
                  >
                    <Text style={styles.hintPillText}>
                      {state.input.hintOpen ? '收起提示' : '查看提示'}
                    </Text>
                  </Pressable>
                  {state.input.hintOpen ? (
                    <AnimatedReveal style={styles.hintBox}>
                      <StatusChip label="解题提示" tone="warning" />
                      <Text style={type.body}>{current.hint_text}</Text>
                    </AnimatedReveal>
                  ) : null}
                </View>
              ) : null}
            </GlassCard>
          ) : (
            <GlassCard variant="elevated" style={styles.completionCard}>
              <StatusChip label="巩固完成" tone="success" />
              <Text accessibilityRole="header" style={type.headline}>
                本轮攻克 {correctCount} / {total} 题
              </Text>
              <Text style={styles.helperText}>
                答对的题目已自动标记为“已攻克”，未答对的题目仍会保留在待攻克错题列表中。
              </Text>
            </GlassCard>
          )}
        </View>
      </ScrollView>

      <View style={styles.dockWrap}>
        <View style={styles.dock}>
          <GlassButton disabled={needsAnswer} label={ctaLabel} onPress={advance} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: {
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    paddingBottom: space.xl,
  },
  column: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    gap: space.md,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  progressCard: {
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    gap: space.sm,
  },
  progressTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressTitle: {
    color: palette.ink,
    fontSize: 15,
    fontWeight: '800',
  },
  progressMeta: {
    color: palette.inkSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  questionCard: {
    padding: space.lg,
    gap: space.lg,
  },
  questionMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: space.sm,
  },
  metaBadges: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  bookmarkBtn: {
    width: touchMin,
    height: touchMin,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -8,
  },
  stem: {
    color: palette.ink,
    fontSize: 20,
    lineHeight: 30,
    fontWeight: '700',
  },
  options: { gap: 10 },
  option: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: 10,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: palette.border,
    backgroundColor: '#F9FCFB',
  },
  optionSelected: { borderColor: palette.primary, backgroundColor: palette.primaryContainer },
  optionCorrect: { borderColor: palette.success, backgroundColor: palette.successContainer },
  optionWrong: { borderColor: palette.error, backgroundColor: palette.errorContainer },
  optionDimmed: { opacity: 0.65 },
  optionTile: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: '#E5F2F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTileSelected: { backgroundColor: palette.primary },
  optionTileCorrect: { backgroundColor: palette.success },
  optionTileWrong: { backgroundColor: palette.error },
  optionLetter: { color: palette.inkSecondary, fontSize: 14, fontWeight: '800' },
  optionLetterActive: { color: palette.onPrimary },
  optionText: { flex: 1, color: palette.ink, fontSize: 16, lineHeight: 24, fontWeight: '500' },
  feedbackBox: {
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: space.sm,
  },
  feedbackCorrect: { backgroundColor: palette.successContainer, borderColor: palette.successBorder },
  feedbackWrong: { backgroundColor: palette.errorContainer, borderColor: palette.errorBorder },
  feedbackHeader: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.sm },
  verdictAnswer: { color: palette.error, fontSize: 14, fontWeight: '700' },
  hintWrap: { gap: space.sm },
  hintPill: {
    minHeight: touchMin,
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: palette.surfaceTonal,
    borderWidth: 1,
    borderColor: palette.borderSubtle,
    justifyContent: 'center',
  },
  hintPillText: { color: palette.primary, fontSize: 14, fontWeight: '700' },
  hintBox: {
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: palette.warningContainer,
    borderWidth: 1,
    borderColor: palette.warningBorder,
    gap: space.sm,
  },
  completionCard: {
    padding: space.xl,
    gap: space.md,
  },
  helperText: {
    color: palette.inkSecondary,
    fontSize: 14,
    lineHeight: 22,
  },
  dockWrap: {
    paddingHorizontal: space.lg,
    paddingTop: space.xs,
    paddingBottom: space.md,
  },
  dock: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 640,
    padding: 8,
    borderRadius: radius.xl,
    backgroundColor: palette.surfaceDock,
    backgroundImage: palette.surfaceDockGradient,
    borderWidth: 1,
    borderColor: palette.glassRim,
    ...dockShadow,
  },
  pressed: { opacity: 0.85 },
});
