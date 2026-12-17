import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { AppState, Platform, Pressable, ScrollView, StyleSheet, Text, Vibration, View } from 'react-native';
import type { Option } from '../practice';
import { reduceDrill, startDrill, type DrillState, type ReviewQuestion } from '../study';
import {
  AnimatedReveal,
  GlassButton,
  GlassCard,
  GlassProgressBar,
  NavPill,
  TimerPill,
  TopBar,
} from './components';
import { BookmarkIcon, CheckIcon, ChevronIcon, CloseIcon } from './Icons';
import {
  dockShadow,
  glassShadow,
  knowledgeShortNames,
  palette,
  radius,
  space,
  tabularNums,
  touchMin,
  type,
  webGlassBlur,
} from './tokens';

const options: Option[] = ['A', 'B', 'C', 'D'];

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
    <View style={styles.root}>
      <ScrollView ref={scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.column}>
          <TopBar
            left={<NavPill back label="退出重练" onPress={onExit} accessibilityLabel="退出巩固重练" />}
            right={
              current && showTimer ? (
                <TimerPill
                  key={state.index}
                  startedAt={state.input.startedAt}
                  responseTime={state.submitted?.response_time_ms}
                />
              ) : null
            }
          />

          <View style={styles.progressStrip}>
            <View style={styles.progressTop}>
              <Text style={styles.progressTitle}>本地巩固 · 不计入采集</Text>
              <Text style={[styles.progressMeta, tabularNums]}>
                {finished ? `已完成 ${total} 题` : `${state.index + 1} / ${total}`}
              </Text>
            </View>
            <GlassProgressBar completed={completed} total={total} label="巩固重练进度" />
          </View>

          {current ? (
            <>
              <GlassCard variant="elevated" style={styles.questionCard}>
                <View style={styles.questionMeta}>
                  <Text style={styles.metaText}>
                    {knowledgeShortNames[current.knowledge_point]} · {current.difficulty_level === 1 ? '基础' : '进阶'}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={bookmarked ? '取消收藏' : '收藏本题'}
                    onPress={() => onToggleBookmark(current.question_id)}
                    android_ripple={{ color: palette.rippleTonal, borderless: true }}
                    style={({ pressed }) => [styles.bookmarkBtn, pressed && styles.pressed]}
                  >
                    <BookmarkIcon color={bookmarked ? palette.primary : palette.inkMuted} filled={bookmarked} />
                  </Pressable>
                </View>

                <Text accessibilityRole="header" style={styles.stem}>
                  {current.stem}
                </Text>
              </GlassCard>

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
                        <Text style={[styles.optionLetter, (selected || correct || wrong) && styles.optionLetterActive]}>
                          {option}
                        </Text>
                      </View>
                      <Text style={styles.optionText}>{current.options[option]}</Text>
                      <View aria-hidden style={styles.optionTail}>
                        {correct ? (
                          <View style={[styles.outcomeDot, styles.outcomeDotOk]}>
                            <CheckIcon color={palette.onPrimary} size={13} />
                          </View>
                        ) : wrong ? (
                          <View style={[styles.outcomeDot, styles.outcomeDotErr]}>
                            <CloseIcon color={palette.onPrimary} size={13} />
                          </View>
                        ) : null}
                      </View>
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
                  <Text style={[styles.verdictTitle, { color: state.submitted.is_correct ? palette.success : palette.error }]}>
                    {state.submitted.is_correct ? '已攻克本题' : `仍需巩固 · 正确答案 ${current.correct_option}`}
                  </Text>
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
                    <Text style={styles.hintPillText}>{state.input.hintOpen ? '收起提示' : '查看提示'}</Text>
                    <ChevronIcon color={palette.primary} size={14} direction={state.input.hintOpen ? 'up' : 'down'} />
                  </Pressable>
                  {state.input.hintOpen ? (
                    <AnimatedReveal style={styles.hintBox}>
                      <Text style={styles.hintTitle}>解题提示</Text>
                      <Text style={type.body}>{current.hint_text}</Text>
                    </AnimatedReveal>
                  ) : null}
                </View>
              ) : null}
            </>
          ) : (
            <GlassCard variant="elevated" style={styles.completionCard}>
              <Text accessibilityRole="header" style={type.display}>
                攻克 {correctCount} / {total}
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
    paddingBottom: 120,
  },
  column: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    gap: 14,
  },
  progressStrip: {
    paddingHorizontal: 4,
    gap: 8,
  },
  progressTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressTitle: {
    color: palette.inkSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  progressMeta: {
    color: palette.ink,
    fontSize: 13,
    fontWeight: '800',
  },
  questionCard: {
    padding: 22,
    gap: 12,
    borderRadius: radius.xxl,
  },
  questionMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaText: {
    color: palette.inkSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  bookmarkBtn: {
    width: touchMin,
    height: touchMin,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -12,
    marginVertical: -12,
  },
  stem: {
    color: palette.ink,
    fontSize: 20,
    lineHeight: 31,
    fontWeight: '700',
  },
  options: { gap: 10 },
  option: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: palette.glassRim,
    borderTopColor: palette.glassRimTop,
    backgroundColor: palette.surfaceOption,
    backgroundImage: palette.surfaceGlassGradient,
    ...webGlassBlur(18, 165),
    ...glassShadow,
  },
  optionSelected: { borderWidth: 1.5, borderColor: palette.primaryBright, backgroundColor: palette.surfaceOptionSelected },
  optionCorrect: { borderWidth: 1.5, borderColor: palette.success, backgroundColor: palette.successContainer, backgroundImage: 'none' },
  optionWrong: { borderWidth: 1.5, borderColor: palette.error, backgroundColor: palette.errorContainer, backgroundImage: 'none' },
  optionDimmed: { opacity: 0.54 },
  optionTile: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: 'rgba(12, 84, 74, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTileSelected: { backgroundColor: palette.primary },
  optionTileCorrect: { backgroundColor: palette.success },
  optionTileWrong: { backgroundColor: palette.error },
  optionLetter: { color: palette.inkSecondary, fontSize: 14, fontWeight: '800' },
  optionLetterActive: { color: palette.onPrimary },
  optionText: { flex: 1, color: palette.ink, fontSize: 16, lineHeight: 24, fontWeight: '500' },
  optionTail: { width: 24, alignItems: 'center', justifyContent: 'center' },
  outcomeDot: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  outcomeDotOk: { backgroundColor: palette.success },
  outcomeDotErr: { backgroundColor: palette.error },
  feedbackBox: {
    padding: 18,
    borderRadius: radius.xl,
    borderWidth: 1,
    gap: 8,
    ...webGlassBlur(18, 165),
  },
  feedbackCorrect: { backgroundColor: palette.successContainer, borderColor: palette.successBorder },
  feedbackWrong: { backgroundColor: palette.errorContainer, borderColor: palette.errorBorder },
  verdictTitle: { fontSize: 15, fontWeight: '800' },
  hintWrap: { gap: 10 },
  hintPill: {
    minHeight: 44,
    alignSelf: 'flex-start',
    paddingHorizontal: 15,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.62)',
    borderWidth: 1,
    borderColor: palette.glassRim,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  hintPillText: { color: palette.primary, fontSize: 13, fontWeight: '700' },
  hintBox: {
    padding: 16,
    borderRadius: radius.lg,
    backgroundColor: palette.warningContainer,
    borderWidth: 1,
    borderColor: palette.warningBorder,
    gap: 6,
  },
  hintTitle: { color: palette.warning, fontSize: 13, fontWeight: '800' },
  completionCard: { padding: 24, gap: 12, borderRadius: radius.xxl },
  helperText: { color: palette.inkSecondary, fontSize: 14, lineHeight: 22 },
  dockWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 12,
    alignItems: 'center',
    pointerEvents: 'box-none',
  },
  dock: {
    width: '100%',
    maxWidth: 640,
    padding: 8,
    borderRadius: 28,
    backgroundColor: palette.surfaceDock,
    backgroundImage: palette.surfaceDockGradient,
    borderWidth: 1,
    borderColor: palette.glassRim,
    borderTopColor: palette.glassRimTop,
    ...webGlassBlur(26, 190),
    ...dockShadow,
  },
  pressed: { opacity: 0.85 },
});
