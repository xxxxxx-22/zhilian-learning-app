import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, Vibration, View } from 'react-native';
import { knowledgeNames } from '../learning';
import type { Feedback, NextQuestion, QuestionView } from '../online';
import type { EditQuestion, Option, QuestionInput } from '../practice';
import {
  AnimatedReveal,
  GlassButton,
  GlassCard,
  GlassProgressBar,
  NavPill,
  NoticeBanner,
  StatusChip,
  TimerPill,
  TopBar,
} from './components';
import { BookmarkIcon } from './Icons';
import {
  dockShadow,
  formatAccuracy,
  formatReasonLabel,
  knowledgeShortNames,
  modeLabels,
  palette,
  radius,
  space,
  tabularNums,
  touchMin,
  type,
} from './tokens';

const options: Option[] = ['A', 'B', 'C', 'D'];

function RecommendationPanel({ decision }: { decision: NextQuestion }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <GlassCard variant="glass" style={styles.debugCard}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={expanded ? '收起推荐详情' : '查看推荐详情'}
        accessibilityHint={modeLabels[decision.mode]}
        aria-expanded={expanded}
        onPress={() => setExpanded(current => !current)}
        android_ripple={{ color: palette.rippleTonal }}
        style={({ pressed }) => [styles.debugHeader, pressed && styles.pressed]}
      >
        <View style={styles.debugHeaderLeft}>
          <Text style={styles.debugTitle}>推荐详情</Text>
          <StatusChip
            label={modeLabels[decision.mode]}
            tone={decision.mode === 'model_active' ? 'info' : decision.mode === 'cold_start' ? 'warning' : 'neutral'}
          />
        </View>
        <Text style={styles.debugToggle}>{expanded ? '收起 ▴' : '展开 ▾'}</Text>
      </Pressable>

      {expanded ? (
        <AnimatedReveal style={styles.debugBody}>
          <View style={styles.debugMetaRow}>
            <View style={styles.debugMetaItem}>
              <Text style={type.caption}>选题理由</Text>
              <Text style={styles.debugMetaValue}>
                {formatReasonLabel(decision.decision_reason)}
              </Text>
              <Text style={[type.caption, styles.rawCode]}>{decision.decision_reason}</Text>
            </View>
            <View style={styles.debugMetaItem}>
              <Text style={type.caption}>本题预测正确率</Text>
              <Text style={[styles.debugMetaValue, tabularNums]}>
                {formatAccuracy(decision.predicted_prob)}
              </Text>
            </View>
          </View>

          {decision.candidates.length > 0 ? (
            <View style={styles.candidateList}>
              <Text style={type.caption}>候选池（展示前 {Math.min(5, decision.candidates.length)} 题）</Text>
              {decision.candidates.slice(0, 5).map(candidate => (
                <View key={candidate.question_id} style={styles.candidateRow}>
                  <View style={styles.candidateLeft}>
                    <Text style={styles.candidateName}>
                      {knowledgeShortNames[candidate.knowledge_point]}
                    </Text>
                    <StatusChip
                      label={candidate.difficulty_level === 1 ? '基础' : '进阶'}
                      tone="neutral"
                    />
                  </View>
                  <Text style={[styles.candidateProb, tabularNums]}>
                    {formatAccuracy(candidate.predicted_prob)}
                  </Text>
                </View>
              ))}
              {decision.candidates.length > 5 ? (
                <Text style={type.caption}>共 {decision.candidates.length} 道候选题</Text>
              ) : null}
            </View>
          ) : null}
        </AnimatedReveal>
      ) : null}
    </GlassCard>
  );
}

export function PracticeScreen({
  input,
  question,
  questionId,
  feedback,
  step,
  total,
  completed,
  correctCount,
  responseTime,
  decision,
  showTimer = true,
  haptics = true,
  bookmarked = false,
  onToggleBookmark,
  onReviewMistakes,
  roundWrongCount = 0,
  roundAverageTimeMs = null,
  locked = false,
  busy = false,
  error = '',
  actionLabel,
  onEdit,
  onAdvance,
  onHome,
  onOverview,
}: {
  input: QuestionInput;
  question: QuestionView | null;
  questionId?: string;
  feedback: Feedback | null;
  step: number;
  total: number;
  completed: number;
  correctCount: number;
  responseTime?: number;
  decision?: NextQuestion;
  showTimer?: boolean;
  haptics?: boolean;
  bookmarked?: boolean;
  onToggleBookmark?: (id: string) => void;
  onReviewMistakes?: () => void;
  roundWrongCount?: number;
  roundAverageTimeMs?: number | null;
  locked?: boolean;
  busy?: boolean;
  error?: string;
  actionLabel?: string;
  onEdit: (action: EditQuestion) => void;
  onAdvance: () => void;
  onHome: () => void;
  onOverview: () => void;
}) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [focusedOption, setFocusedOption] = useState<Option | null>(null);
  const { selectedOption, hintOpen, startedAt } = input;
  const submitted = feedback?.attempt;
  const finished = !question;
  const needsAnswer = !finished && !submitted && !selectedOption;
  const optionsLocked = Boolean(submitted || locked || busy);

  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [question]);

  useEffect(() => {
    if (!hintOpen && !submitted) return;
    const frame = requestAnimationFrame(() => scroll.current?.scrollToEnd({ animated: true }));
    return () => cancelAnimationFrame(frame);
  }, [hintOpen, submitted]);

  const primaryLabel = busy
    ? '正在处理…'
    : actionLabel ?? (finished ? '再练一次' : submitted ? (step === total ? '查看结果' : '下一题') : '提交答案');

  const roundAccuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;

  function handleAdvance() {
    if (!finished && !submitted && selectedOption && Platform.OS === 'android' && haptics) {
      Vibration.vibrate(18);
    }
    onAdvance();
  }

  return (
    <View style={styles.root}>
      <ScrollView ref={scroll} contentContainerStyle={styles.scrollContent}>
        <View style={styles.column}>
          <TopBar
            left={<NavPill label="‹ 首页" onPress={onHome} disabled={busy} accessibilityLabel="返回首页" />}
            right={(
              <View style={styles.topActions}>
                {question && showTimer ? (
                  <TimerPill
                    key={step}
                    startedAt={startedAt}
                    responseTime={submitted?.response_time_ms ?? responseTime}
                  />
                ) : null}
                <NavPill label="概览" onPress={onOverview} disabled={busy} accessibilityLabel="学习概览" />
              </View>
            )}
          />

          <GlassCard variant="glass" style={styles.progressCard}>
            <View style={styles.progressHeader}>
              <Text accessibilityRole="header" style={styles.progressTopic}>
                概率基础
              </Text>
              <Text style={[styles.progressCount, tabularNums]}>
                {finished ? `已完成 ${total} 题` : `第 ${step} 题 / 共 ${total} 题`}
              </Text>
            </View>
            <GlassProgressBar completed={completed} total={total} />
          </GlassCard>

          {decision ? <RecommendationPanel decision={decision} /> : null}

          {question ? (
            <GlassCard variant="elevated" style={styles.questionCard}>
              <View style={styles.questionMeta}>
                <StatusChip label={knowledgeNames[question.knowledge_point]} tone="primary" />
                <StatusChip
                  label={question.difficulty_level === 1 ? '基础题' : '进阶题'}
                  tone={question.difficulty_level === 1 ? 'neutral' : 'info'}
                />
              </View>

              <Text accessibilityRole="header" style={styles.stem}>
                {question.stem}
              </Text>

              <View accessibilityRole="radiogroup" accessibilityLabel="单选题选项" style={styles.options}>
                {options.map(option => {
                  const selected = selectedOption === option;
                  const correct = feedback?.correct_option === option;
                  const wrong = Boolean(submitted && selected && !correct);
                  const dimmed = Boolean(submitted && !correct && !wrong);
                  const select = () => {
                    if (Platform.OS === 'android' && haptics) Vibration.vibrate(10);
                    onEdit({ type: 'select', option });
                  };

                  return (
                    <Pressable
                      key={option}
                      accessibilityRole="radio"
                      accessibilityLabel={`${option} ${question.options[option]}${correct ? '，正确答案' : wrong ? '，已选错' : ''}`}
                      aria-checked={selected}
                      disabled={optionsLocked}
                      onPress={select}
                      onFocus={() => setFocusedOption(option)}
                      onBlur={() => setFocusedOption(null)}
                      android_ripple={{ color: palette.rippleTonal }}
                      onKeyDown={Platform.OS === 'web' && !optionsLocked ? event => {
                        if (!('key' in event) || event.key !== ' ') return;
                        event.preventDefault();
                        select();
                      } : undefined}
                      style={({ pressed }) => [
                        styles.option,
                        selected && !submitted && styles.optionSelected,
                        correct && styles.optionCorrect,
                        wrong && styles.optionWrong,
                        dimmed && styles.optionDimmed,
                        pressed && !optionsLocked && styles.pressed,
                        focusedOption === option && styles.focused,
                      ]}
                    >
                      <View
                        style={[
                          styles.optionTile,
                          selected && !submitted && styles.optionTileSelected,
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

                      <Text style={styles.optionText}>{question.options[option]}</Text>

                      {correct ? (
                        <StatusChip label="正确" tone="success" />
                      ) : wrong ? (
                        <StatusChip label="选错" tone="error" />
                      ) : !submitted ? (
                        <View aria-hidden style={[styles.radioOuter, selected && styles.radioOuterSelected]}>
                          {selected ? <View style={styles.radioInner} /> : null}
                        </View>
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>

              {feedback ? (
                <AnimatedReveal
                  style={[
                    styles.feedbackBox,
                    feedback.attempt.is_correct ? styles.feedbackCorrect : styles.feedbackWrong,
                  ]}
                >
                  <View aria-live="polite" style={styles.feedbackBody}>
                    <View style={styles.feedbackHeaderRow}>
                      <View style={styles.feedbackHeader}>
                        <StatusChip
                          label={feedback.attempt.is_correct ? '回答正确' : '回答有误'}
                          tone={feedback.attempt.is_correct ? 'success' : 'error'}
                        />
                        {!feedback.attempt.is_correct ? (
                          <Text style={styles.verdictAnswer}>正确答案：{feedback.correct_option}</Text>
                        ) : null}
                      </View>
                      {onToggleBookmark && questionId ? (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={bookmarked ? '取消收藏' : '收藏本题'}
                          onPress={() => onToggleBookmark(questionId)}
                          android_ripple={{ color: palette.rippleTonal }}
                          style={({ pressed }) => [styles.bookmarkChip, pressed && styles.pressed]}
                        >
                          <BookmarkIcon
                            color={bookmarked ? palette.primary : palette.inkSecondary}
                            size={16}
                            filled={bookmarked}
                          />
                          <Text style={[styles.bookmarkLabel, bookmarked && styles.bookmarkLabelActive]}>
                            {bookmarked ? '已收藏' : '收藏'}
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>
                    <Text style={type.body}>{feedback.explanation}</Text>
                  </View>
                </AnimatedReveal>
              ) : (
                <View style={styles.hintSection}>
                  <Pressable
                    accessibilityRole="button"
                    disabled={optionsLocked}
                    aria-expanded={hintOpen}
                    onPress={() => onEdit({ type: 'toggleHint' })}
                    android_ripple={{ color: palette.rippleTonal }}
                    style={({ pressed }) => [styles.hintPill, pressed && !optionsLocked && styles.pressed]}
                  >
                    <Text style={styles.hintPillText}>{hintOpen ? '收起提示' : '查看提示'}</Text>
                  </Pressable>

                  {hintOpen ? (
                    <AnimatedReveal style={styles.hintBox}>
                      <StatusChip label="解题提示" tone="warning" />
                      <Text style={type.body}>{question.hint_text}</Text>
                    </AnimatedReveal>
                  ) : null}
                </View>
              )}
            </GlassCard>
          ) : (
            <GlassCard variant="elevated" style={styles.completionCard}>
              <View aria-live="polite" style={styles.completionBody}>
                <StatusChip label="本轮结束" tone="success" />
                <Text accessibilityRole="header" style={type.headline}>
                  练习完成
                </Text>
                <Text style={styles.helperText}>
                  你已完成本轮全部 {total} 道概率基础题，可以前往学习概览查看各知识点表现。
                </Text>

                <View style={styles.completionGrid}>
                  <View style={[styles.completionCell, styles.completionCellPrimary]}>
                    <Text style={type.caption}>本轮正确率</Text>
                    <Text style={[styles.completionValue, tabularNums]}>{roundAccuracy}%</Text>
                  </View>
                  <View style={styles.completionCell}>
                    <Text style={type.caption}>答对题数</Text>
                    <Text style={[styles.completionValue, tabularNums]}>
                      {correctCount} / {total}
                    </Text>
                  </View>
                  {roundAverageTimeMs !== null ? (
                    <View style={styles.completionCell}>
                      <Text style={type.caption}>平均耗时</Text>
                      <Text style={[styles.completionValue, tabularNums]}>
                        {(roundAverageTimeMs / 1000).toFixed(1)}s
                      </Text>
                    </View>
                  ) : null}
                </View>

                {roundWrongCount > 0 && onReviewMistakes ? (
                  <GlassButton
                    label={`复盘本轮错题（${roundWrongCount} 题）`}
                    onPress={onReviewMistakes}
                    disabled={busy}
                  />
                ) : null}

                <GlassButton
                  label="查看学习概览"
                  variant="tonal"
                  onPress={onOverview}
                  disabled={busy}
                />
              </View>
            </GlassCard>
          )}
        </View>
      </ScrollView>

      <View style={styles.dockWrap}>
        <View style={styles.dock}>
          <NoticeBanner message={error} tone="error" />
          <GlassButton disabled={needsAnswer || busy} onPress={handleAdvance} label={primaryLabel} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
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
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: space.sm,
  },

  progressCard: {
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    gap: space.sm,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: space.sm,
  },
  progressTopic: {
    color: palette.ink,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '800',
  },
  progressCount: {
    color: palette.inkSecondary,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
  },

  debugCard: {
    paddingVertical: space.xs,
    paddingHorizontal: space.md,
    gap: space.sm,
  },
  debugHeader: {
    minHeight: touchMin,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: space.sm,
  },
  debugHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    flexWrap: 'wrap',
  },
  debugTitle: {
    color: palette.primary,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
  debugToggle: {
    color: palette.inkSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  debugBody: {
    paddingBottom: space.sm,
    gap: space.md,
  },
  debugMetaRow: {
    flexDirection: 'row',
    gap: space.md,
    paddingTop: space.xs,
    borderTopWidth: 1,
    borderColor: palette.borderSubtle,
  },
  debugMetaItem: {
    flex: 1,
    gap: 2,
  },
  debugMetaValue: {
    color: palette.ink,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
  rawCode: {
    fontSize: 11,
  },
  candidateList: {
    gap: 6,
  },
  candidateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    paddingHorizontal: space.sm,
    borderRadius: radius.sm,
    backgroundColor: palette.surfaceTonal,
  },
  candidateLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  candidateName: {
    color: palette.ink,
    fontSize: 13,
    fontWeight: '600',
  },
  candidateProb: {
    color: palette.info,
    fontSize: 13,
    fontWeight: '700',
  },

  questionCard: {
    padding: space.lg,
    gap: space.lg,
  },
  questionMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space.sm,
  },
  stem: {
    color: palette.ink,
    fontSize: 20,
    lineHeight: 30,
    fontWeight: '700',
  },
  options: {
    gap: 10,
  },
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
    overflow: 'hidden',
  },
  optionSelected: {
    borderColor: palette.primary,
    backgroundColor: palette.primaryContainer,
  },
  optionCorrect: {
    borderColor: palette.success,
    backgroundColor: palette.successContainer,
  },
  optionWrong: {
    borderColor: palette.error,
    backgroundColor: palette.errorContainer,
  },
  optionDimmed: {
    opacity: 0.65,
  },
  optionTile: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: '#E5F2F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTileSelected: {
    backgroundColor: palette.primary,
  },
  optionTileCorrect: {
    backgroundColor: palette.success,
  },
  optionTileWrong: {
    backgroundColor: palette.error,
  },
  optionLetter: {
    color: palette.inkSecondary,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '800',
  },
  optionLetterActive: {
    color: palette.onPrimary,
  },
  optionText: {
    flex: 1,
    color: palette.ink,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '500',
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.75,
    borderColor: '#75A29B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterSelected: {
    borderColor: palette.primary,
  },
  radioInner: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: palette.primary,
  },

  hintSection: {
    gap: space.sm,
  },
  hintPill: {
    minHeight: touchMin,
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: palette.surfaceTonal,
    borderWidth: 1,
    borderColor: palette.borderSubtle,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  hintPillText: {
    color: palette.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  hintBox: {
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: palette.warningContainer,
    borderWidth: 1,
    borderColor: palette.warningBorder,
    gap: space.sm,
  },

  feedbackBox: {
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  feedbackCorrect: {
    backgroundColor: palette.successContainer,
    borderColor: palette.successBorder,
  },
  feedbackWrong: {
    backgroundColor: palette.errorContainer,
    borderColor: palette.errorBorder,
  },
  feedbackBody: {
    gap: space.sm,
  },
  feedbackHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  feedbackHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  bookmarkChip: {
    minHeight: touchMin,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: '#FFFFFFD8',
    borderWidth: 1,
    borderColor: palette.borderSubtle,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  bookmarkLabel: {
    color: palette.inkSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  bookmarkLabelActive: {
    color: palette.primary,
  },
  verdictAnswer: {
    color: palette.error,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },

  completionCard: {
    padding: space.xl,
  },
  completionBody: {
    gap: space.md,
  },
  helperText: {
    color: palette.inkSecondary,
    fontSize: 14,
    lineHeight: 22,
  },
  completionGrid: {
    flexDirection: 'row',
    gap: space.md,
  },
  completionCell: {
    flex: 1,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: palette.surfaceTonal,
    borderWidth: 1,
    borderColor: palette.borderSubtle,
    gap: 4,
  },
  completionCellPrimary: {
    backgroundColor: palette.primaryContainer,
    borderColor: '#BCEAD9',
  },
  completionValue: {
    color: palette.ink,
    fontSize: 26,
    lineHeight: 34,
    fontWeight: '800',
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
    gap: space.sm,
    borderRadius: radius.xl,
    backgroundColor: palette.surfaceDock,
    backgroundImage: palette.surfaceDockGradient,
    borderWidth: 1,
    borderColor: palette.glassRim,
    ...dockShadow,
  },
  pressed: {
    opacity: 0.86,
  },
  focused: {
    outlineColor: palette.focus,
    outlineWidth: 2,
    outlineOffset: 2,
    outlineStyle: 'solid',
  },
});
