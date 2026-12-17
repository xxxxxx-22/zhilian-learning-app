import { useContext, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, Platform, Pressable, ScrollView, StyleSheet, Text, Vibration, View } from 'react-native';
import { confidenceLabels, isHighConfWrong, isLowConfCorrect, type RoleBreakdown } from '../learning';
import type { Feedback, NextQuestion, QuestionView } from '../online';
import type { Confidence, EditQuestion, Option, QuestionInput } from '../practice';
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
import { BookmarkIcon, CheckIcon, ChevronIcon, CloseIcon, ConfidenceBarsIcon, LensPairIcon } from './Icons';
import {
  ReduceMotion,
  dockShadow,
  formatAccuracy,
  formatReasonLabel,
  glassShadow,
  knowledgeShortNames,
  modeLabels,
  palette,
  radius,
  space,
  tabularNums,
  touchMin,
  type,
  webGlassBlur,
} from './tokens';

const options: Option[] = ['A', 'B', 'C', 'D'];

const confidenceTiers: { id: Confidence; label: string; level: 1 | 2 | 3 }[] = [
  { id: 'guess', label: '纯靠猜测', level: 1 },
  { id: 'unsure', label: '不太确定', level: 2 },
  { id: 'sure', label: '很有把握', level: 3 },
];

function ConfidenceLensButton({
  tier,
  disabled,
  onPress,
}: {
  tier: (typeof confidenceTiers)[number];
  disabled: boolean;
  onPress: () => void;
}) {
  const reduceMotion = useContext(ReduceMotion);
  const scale = useRef(new Animated.Value(1)).current;
  const [focused, setFocused] = useState(false);

  const springTo = (toValue: number) => {
    if (reduceMotion) {
      scale.setValue(1);
      return;
    }
    Animated.spring(scale, {
      toValue,
      speed: 44,
      bounciness: 4,
      isInteraction: false,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  };

  const isSure = tier.id === 'sure';
  const isUnsure = tier.id === 'unsure';
  // Equal tonal visual weight across all three tiers so no confidence level looks pre-favored.
  const tintColor = isSure ? palette.primary : isUnsure ? palette.cerulean : palette.warning;
  const finalColor = disabled ? palette.inkMuted : tintColor;

  return (
    <Animated.View style={[styles.confFlex, { transform: [{ scale }] }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`以「${tier.label}」提交答案`}
        disabled={disabled}
        onPress={onPress}
        onPressIn={() => springTo(0.95)}
        onPressOut={() => springTo(1)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        android_ripple={{ color: palette.rippleTonal }}
        style={({ pressed }) => [
          styles.confBtn,
          tier.id === 'guess' && styles.confBtnGuess,
          isUnsure && styles.confBtnUnsure,
          isSure && styles.confBtnSure,
          disabled && styles.confBtnDisabled,
          pressed && !disabled && styles.pressed,
          focused && styles.focused,
        ]}
      >
        <ConfidenceBarsIcon color={finalColor} level={tier.level} size={17} />
        <Text numberOfLines={1} style={[styles.confLabel, { color: finalColor }]}>
          {tier.label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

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
          <Text style={styles.debugModeText}>· {modeLabels[decision.mode]}</Text>
        </View>
        <View style={styles.debugToggleRow}>
          <Text style={styles.debugToggle}>{expanded ? '收起' : '展开'}</Text>
          <ChevronIcon color={palette.inkSecondary} size={14} direction={expanded ? 'up' : 'down'} />
        </View>
      </Pressable>

      {expanded ? (
        <AnimatedReveal style={styles.debugBody}>
          <View style={styles.debugMetaRow}>
            <View style={styles.debugMetaItem}>
              <Text style={type.caption}>选题理由</Text>
              <Text style={styles.debugMetaValue}>{formatReasonLabel(decision.decision_reason)}</Text>
              <Text style={[type.caption, styles.rawCode]}>{decision.decision_reason}</Text>
            </View>
            <View style={styles.debugMetaItem}>
              <Text style={type.caption}>本题预测正确率</Text>
              <Text style={[styles.debugMetaValue, tabularNums]}>{formatAccuracy(decision.predicted_prob)}</Text>
            </View>
          </View>

          {decision.candidates.length > 0 ? (
            <View style={styles.candidateList}>
              <Text style={type.caption}>候选池（展示前 {Math.min(5, decision.candidates.length)} 题）</Text>
              {decision.candidates.slice(0, 5).map(candidate => (
                <View key={candidate.question_id} style={styles.candidateRow}>
                  <Text style={styles.candidateName}>
                    {knowledgeShortNames[candidate.knowledge_point]} · {candidate.difficulty_level === 1 ? '基础' : '进阶'}
                  </Text>
                  <Text style={[styles.candidateProb, tabularNums]}>{formatAccuracy(candidate.predicted_prob)}</Text>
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
  baseCompleted,
  followupCompleted = 0,
  completed,
  correctCount,
  responseTime,
  decision,
  previousConfidence = null,
  showTimer = true,
  haptics = true,
  bookmarked = false,
  onToggleBookmark,
  onReviewMistakes,
  roundWrongCount = 0,
  roundHighConfWrongCount = 0,
  roundAverageTimeMs = null,
  roundByRole,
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
  baseCompleted?: number;
  followupCompleted?: number;
  completed: number;
  correctCount: number;
  responseTime?: number;
  decision?: NextQuestion;
  previousConfidence?: Confidence | null;
  showTimer?: boolean;
  haptics?: boolean;
  bookmarked?: boolean;
  onToggleBookmark?: (id: string) => void;
  onReviewMistakes?: () => void;
  roundWrongCount?: number;
  roundHighConfWrongCount?: number;
  roundAverageTimeMs?: number | null;
  roundByRole?: RoleBreakdown;
  locked?: boolean;
  busy?: boolean;
  error?: string;
  actionLabel?: string;
  onEdit: (action: EditQuestion) => void;
  onAdvance: (confidence?: Confidence | null) => void;
  onHome: () => void;
  onOverview: () => void;
}) {
  const reduceMotion = useContext(ReduceMotion);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const dockLift = useRef(new Animated.Value(0.985)).current;
  const [focusedOption, setFocusedOption] = useState<Option | null>(null);
  const { selectedOption, hintOpen, startedAt } = input;
  const submitted = feedback?.attempt;
  const finished = !question;
  const needsAnswer = !finished && !submitted && !selectedOption;
  const optionsLocked = Boolean(submitted || locked || busy);
  const role = question?.item_role ?? 'base';
  const isVariant = role === 'variant';
  const isProbe = role === 'probe';
  const isFollowup = isVariant || isProbe;
  const doneBase = baseCompleted ?? Math.min(completed, total);
  const progressValue = finished ? total : isFollowup ? doneBase : doneBase + (submitted ? 1 : 0);

  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [questionId, step]);

  useEffect(() => {
    if (!hintOpen && !submitted) return;
    const frame = requestAnimationFrame(() => scroll.current?.scrollToEnd({ animated: true }));
    return () => cancelAnimationFrame(frame);
  }, [hintOpen, submitted]);

  useEffect(() => {
    const target = selectedOption && !submitted ? 1 : 0.985;
    if (reduceMotion) {
      dockLift.setValue(1);
      return;
    }
    Animated.spring(dockLift, {
      toValue: target,
      speed: 32,
      bounciness: 5,
      isInteraction: false,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [selectedOption, submitted, reduceMotion, dockLift]);

  const isLast = feedback?.session_complete ?? (!isFollowup && doneBase + (submitted ? 1 : 0) >= total);
  const nextLabel = isLast
    ? '查看本轮结果'
    : feedback?.next_role === 'variant'
      ? '进入巩固变式'
      : feedback?.next_role === 'probe'
        ? '进入反例探针'
        : '下一题';
  const primaryLabel = busy ? '正在处理…' : actionLabel ?? (finished ? '再练一次' : nextLabel);
  const totalAnswered = Math.max(completed, doneBase + followupCompleted);
  const fallbackBaseCount = doneBase || total;
  const baseStat = roundByRole?.base ?? {
    count: fallbackBaseCount,
    correct: Math.min(correctCount, fallbackBaseCount),
    accuracy: fallbackBaseCount > 0 ? Math.min(correctCount, fallbackBaseCount) / fallbackBaseCount : null,
  };
  const variantStat = roundByRole?.variant ?? { count: 0, correct: 0, accuracy: null };
  const probeStat = roundByRole?.probe ?? { count: 0, correct: 0, accuracy: null };

  function vibrate(ms: number) {
    if (Platform.OS === 'android' && haptics) Vibration.vibrate(ms);
  }

  function handleSubmitWithConfidence(tier: Confidence) {
    if (needsAnswer || busy || locked) return;
    vibrate(18);
    onAdvance(tier);
  }

  const showConfidenceDock = !finished && !submitted && !locked && !busy && !actionLabel;
  const highConfWrong = submitted ? isHighConfWrong(submitted) : false;
  const lowConfCorrect = submitted ? isLowConfCorrect(submitted) : false;
  const highConfProbeNext = Boolean(
    submitted && submitted.is_correct && submitted.confidence === 'sure' && feedback?.next_role === 'probe',
  );
  const followupCue = isVariant
    ? `基于上一题${previousConfidence ? `「${confidenceLabels[previousConfidence]}」` : ''}，换一种问法再核实一次`
    : isProbe
      ? '基于上一题「很有把握」，用典型反例检验边界理解'
      : '';

  return (
    <View style={styles.root}>
      <ScrollView ref={scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.column}>
          <TopBar
            left={<NavPill back label="首页" onPress={onHome} disabled={busy} accessibilityLabel="返回首页" />}
            right={(
              <View style={styles.topActions}>
                {question && showTimer ? (
                  <TimerPill
                    key={questionId ?? step}
                    startedAt={startedAt}
                    responseTime={submitted?.response_time_ms ?? responseTime}
                  />
                ) : null}
                <NavPill label="概览" onPress={onOverview} disabled={busy} accessibilityLabel="学习概览" />
              </View>
            )}
          />

          <View style={styles.progressStrip}>
            <View style={styles.progressHeader}>
              <View style={styles.progressLeft}>
                <Text style={[styles.progressCount, tabularNums]}>
                  {finished
                    ? `已完成 ${total} 题`
                    : isFollowup
                      ? `主干 ${doneBase} / ${total}`
                      : `主干 ${Math.min(doneBase + 1, total)} / ${total}`}
                </Text>
                {isVariant ? (
                  <StatusChip
                    label="追问 · 巩固变式"
                    tone="info"
                    icon={<LensPairIcon color={palette.info} size={14} />}
                  />
                ) : isProbe ? (
                  <StatusChip
                    label="追问 · 反例探针"
                    tone="probe"
                    icon={<LensPairIcon color={palette.probe} size={14} />}
                  />
                ) : null}
              </View>
              <Text style={[type.caption, tabularNums]}>
                {followupCompleted > 0
                  ? `含 ${followupCompleted} 道追问`
                  : totalAnswered > 0
                    ? `已对 ${correctCount}/${totalAnswered}`
                    : '概率基础'}
              </Text>
            </View>
            <GlassProgressBar
              completed={progressValue}
              total={total}
              tone={isProbe ? 'probe' : isVariant ? 'cerulean' : 'primary'}
            />
          </View>

          {question ? (
            <>
              <GlassCard variant="elevated" style={styles.questionPlane}>
                <Text style={styles.questionMetaText}>
                  {knowledgeShortNames[question.knowledge_point]} · {question.difficulty_level === 1 ? '基础' : '进阶'}
                </Text>
                {followupCue ? (
                  <View style={[styles.followupBanner, isProbe && styles.followupBannerProbe]}>
                    <LensPairIcon color={isProbe ? palette.probe : palette.cerulean} size={15} />
                    <Text style={[styles.followupBannerText, isProbe && styles.followupBannerTextProbe]}>
                      {followupCue}
                    </Text>
                  </View>
                ) : null}
                <Text accessibilityRole="header" style={styles.stem}>
                  {question.stem}
                </Text>
              </GlassCard>

              <View accessibilityRole="radiogroup" accessibilityLabel="单选题选项" style={styles.options}>
                {options.map(option => {
                  const selected = selectedOption === option;
                  const correct = feedback?.correct_option === option;
                  const wrong = Boolean(submitted && selected && !correct);
                  const dimmed = Boolean(submitted && !correct && !wrong);
                  const select = () => {
                    vibrate(10);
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
                        pressed && !optionsLocked && styles.optionPressed,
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

                      <View aria-hidden style={styles.optionTail}>
                        {correct ? (
                          <View style={[styles.outcomeDot, styles.outcomeDotOk]}>
                            <CheckIcon color={palette.onPrimary} size={13} />
                          </View>
                        ) : wrong ? (
                          <View style={[styles.outcomeDot, styles.outcomeDotErr]}>
                            <CloseIcon color={palette.onPrimary} size={13} />
                          </View>
                        ) : !submitted ? (
                          <View style={[styles.radioOuter, selected && styles.radioOuterSelected]}>
                            {selected ? <View style={styles.radioInner} /> : null}
                          </View>
                        ) : null}
                      </View>
                    </Pressable>
                  );
                })}
              </View>

              {feedback ? (
                <AnimatedReveal
                  style={[
                    styles.feedbackSheet,
                    feedback.attempt.is_correct ? styles.feedbackCorrect : styles.feedbackWrong,
                  ]}
                >
                  <View aria-live="polite" style={styles.feedbackBody}>
                    <View style={styles.feedbackHeaderRow}>
                      <View style={styles.feedbackHeader}>
                        <Text style={[styles.verdictTitle, feedback.attempt.is_correct ? styles.verdictOk : styles.verdictErr]}>
                          {feedback.attempt.is_correct ? '回答正确' : `回答有误 · 正确答案 ${feedback.correct_option}`}
                        </Text>
                        {submitted?.confidence ? (
                          <Text style={styles.verdictConf}>· {confidenceLabels[submitted.confidence]}</Text>
                        ) : null}
                      </View>
                      {onToggleBookmark && questionId ? (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={bookmarked ? '取消收藏' : '收藏巩固'}
                          onPress={() => onToggleBookmark(questionId)}
                          android_ripple={{ color: palette.rippleTonal }}
                          style={({ pressed }) => [styles.bookmarkChip, pressed && styles.pressed]}
                        >
                          <BookmarkIcon
                            color={bookmarked ? palette.primary : palette.inkSecondary}
                            size={15}
                            filled={bookmarked}
                          />
                          <Text style={[styles.bookmarkLabel, bookmarked && styles.bookmarkLabelActive]}>
                            {bookmarked ? '已收藏' : lowConfCorrect && feedback.next_role !== 'variant' ? '收藏巩固' : '收藏'}
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>

                    {highConfWrong ? (
                      <View style={styles.metaNoteRow}>
                        <StatusChip label="值得复查" tone="review" />
                        <Text style={styles.metaNoteText}>你很有把握但答错了，已标入错题本方便回头检查。</Text>
                      </View>
                    ) : lowConfCorrect && feedback.next_role === 'variant' ? (
                      <View style={styles.metaNoteRow}>
                        <StatusChip label="核实巩固" tone="info" />
                        <Text style={styles.metaNoteText}>已答对，下一题将用同概念换问法再确认一次。</Text>
                      </View>
                    ) : highConfProbeNext ? (
                      <View style={styles.metaNoteRow}>
                        <StatusChip label="反例探针" tone="probe" />
                        <Text style={styles.metaNoteText}>很有把握且答对，下一题用典型反例验证边界理解。</Text>
                      </View>
                    ) : lowConfCorrect ? (
                      <View style={styles.metaNoteRow}>
                        <StatusChip label="建议巩固" tone="info" />
                        <Text style={styles.metaNoteText}>答对但把握不高，可点击右上角收藏稍后重练。</Text>
                      </View>
                    ) : null}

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
                    <ChevronIcon color={palette.primary} size={14} direction={hintOpen ? 'up' : 'down'} />
                  </Pressable>

                  {hintOpen ? (
                    <AnimatedReveal style={styles.hintBox}>
                      <Text style={styles.hintTitle}>解题提示</Text>
                      <Text style={type.body}>{question.hint_text}</Text>
                    </AnimatedReveal>
                  ) : null}
                </View>
              )}

              {submitted && decision ? <RecommendationPanel decision={decision} /> : null}
            </>
          ) : (
            <GlassCard variant="elevated" style={styles.completionCard}>
              <View aria-live="polite" style={styles.completionBody}>
                <Text accessibilityRole="header" style={type.display}>
                  本轮完成
                </Text>
                <Text style={styles.helperText}>
                  已完成 {total} 道主干题{followupCompleted > 0 ? `及 ${followupCompleted} 道针对性追问` : ''}，可复盘错题或前往概览查看各知识点与信心表现。
                </Text>

                <View style={styles.completionHero}>
                  <Text style={[styles.completionBig, tabularNums]}>{formatAccuracy(baseStat.accuracy)}</Text>
                  <Text style={styles.completionBigLabel}>
                    主干题正确率 · 答对 {baseStat.correct} / {baseStat.count}
                  </Text>
                </View>

                <View style={styles.completionStrip}>
                  <View style={styles.completionCell}>
                    <Text style={type.caption}>主干 · {formatAccuracy(baseStat.accuracy)}</Text>
                    <Text style={[styles.completionValue, tabularNums]}>
                      {baseStat.count > 0 ? `${baseStat.correct}/${baseStat.count}` : '—'}
                    </Text>
                  </View>
                  <View style={styles.completionDivider} />
                  <View style={styles.completionCell}>
                    <Text style={type.caption}>
                      {variantStat.count > 0 ? `变式 · ${formatAccuracy(variantStat.accuracy)}` : '变式 · 0 题'}
                    </Text>
                    <Text style={[styles.completionValue, tabularNums]}>
                      {variantStat.count > 0 ? `${variantStat.correct}/${variantStat.count}` : '—'}
                    </Text>
                  </View>
                  <View style={styles.completionDivider} />
                  <View style={styles.completionCell}>
                    <Text style={type.caption}>
                      {probeStat.count > 0 ? `探针 · ${formatAccuracy(probeStat.accuracy)}` : '探针 · 0 题'}
                    </Text>
                    <Text style={[styles.completionValue, tabularNums]}>
                      {probeStat.count > 0 ? `${probeStat.correct}/${probeStat.count}` : '—'}
                    </Text>
                  </View>
                </View>

                <View style={[styles.completionStrip, styles.completionStripSecondary]}>
                  <View style={styles.completionCell}>
                    <Text style={type.caption}>值得复查</Text>
                    <Text style={[styles.completionValue, roundHighConfWrongCount > 0 && { color: palette.review }, tabularNums]}>
                      {roundHighConfWrongCount} 题
                    </Text>
                  </View>
                  <View style={styles.completionDivider} />
                  <View style={styles.completionCell}>
                    <Text style={type.caption}>平均耗时</Text>
                    <Text style={[styles.completionValue, tabularNums]}>
                      {roundAverageTimeMs === null ? '—' : `${(roundAverageTimeMs / 1000).toFixed(1)}s`}
                    </Text>
                  </View>
                </View>

                <View style={styles.completionActions}>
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
              </View>
            </GlassCard>
          )}
        </View>
      </ScrollView>

      <View style={styles.dockWrap}>
        <Animated.View style={[styles.dock, { transform: [{ scale: showConfidenceDock ? dockLift : 1 }] }]}>
          <NoticeBanner message={error} tone="error" />
          {showConfidenceDock ? (
            <View style={styles.confDockInner}>
              <Text style={[styles.confPrompt, !needsAnswer && styles.confPromptReady]}>
                {needsAnswer ? '先选择 A / B / C / D，再按把握度提交' : '按把握度点击直接提交'}
              </Text>
              <View style={styles.confRow}>
                {confidenceTiers.map(tier => (
                  <ConfidenceLensButton
                    key={tier.id}
                    tier={tier}
                    disabled={needsAnswer}
                    onPress={() => handleSubmitWithConfidence(tier.id)}
                  />
                ))}
              </View>
            </View>
          ) : (
            <GlassButton
              disabled={busy}
              onPress={() => {
                vibrate(14);
                onAdvance();
              }}
              label={primaryLabel}
              icon={!busy && submitted && !isLast ? <ChevronIcon color={palette.onPrimary} size={15} direction="right" /> : undefined}
            />
          )}
        </Animated.View>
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
    paddingTop: space.sm,
    paddingBottom: 176,
  },
  column: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    gap: 11,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },

  progressStrip: {
    paddingHorizontal: 4,
    gap: 8,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  progressLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  progressCount: {
    color: palette.ink,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '800',
  },

  questionPlane: {
    paddingHorizontal: 18,
    paddingVertical: 18,
    gap: 10,
    borderRadius: radius.xxl,
  },
  questionMetaText: {
    color: palette.inkSecondary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  followupBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.sm,
    backgroundColor: palette.ceruleanContainer,
    borderWidth: 1,
    borderColor: palette.ceruleanBorder,
  },
  followupBannerProbe: {
    backgroundColor: palette.probeContainer,
    borderColor: palette.probeBorder,
  },
  followupBannerText: {
    flex: 1,
    color: palette.cerulean,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
  },
  followupBannerTextProbe: {
    color: palette.probe,
  },
  stem: {
    color: palette.ink,
    fontSize: 20,
    lineHeight: 31,
    fontWeight: '700',
    letterSpacing: -0.2,
  },

  options: {
    gap: 8,
  },
  option: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: palette.glassRim,
    borderTopColor: palette.glassRimTop,
    backgroundColor: palette.surfaceOption,
    backgroundImage: palette.surfaceGlassGradient,
    overflow: 'hidden',
    ...webGlassBlur(18, 165),
    ...glassShadow,
  },
  optionSelected: {
    borderWidth: 1.5,
    borderColor: palette.primaryBright,
    borderTopColor: palette.primaryTopRim,
    backgroundColor: palette.surfaceOptionSelected,
    backgroundImage: 'linear-gradient(155deg, rgba(226,250,242,0.96), rgba(196,240,226,0.82))',
    boxShadow: '0px 8px 22px rgba(8, 99, 86, 0.16), inset 0px 1px 0px rgba(255, 255, 255, 0.95)',
  },
  optionCorrect: {
    borderWidth: 1.5,
    borderColor: palette.success,
    backgroundColor: palette.successContainer,
    backgroundImage: 'none',
  },
  optionWrong: {
    borderWidth: 1.5,
    borderColor: palette.error,
    backgroundColor: palette.errorContainer,
    backgroundImage: 'none',
  },
  optionDimmed: {
    opacity: 0.54,
  },
  optionPressed: {
    transform: [{ scale: 0.988 }],
  },
  optionTile: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: 'rgba(12, 84, 74, 0.08)',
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
  optionTail: {
    width: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.75,
    borderColor: 'rgba(18, 92, 82, 0.34)',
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
  outcomeDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outcomeDotOk: {
    backgroundColor: palette.success,
  },
  outcomeDotErr: {
    backgroundColor: palette.error,
  },

  hintSection: {
    gap: 10,
  },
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
    overflow: 'hidden',
    ...webGlassBlur(16, 160),
    ...glassShadow,
  },
  hintPillText: {
    color: palette.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  hintBox: {
    padding: 16,
    borderRadius: radius.lg,
    backgroundColor: palette.warningContainer,
    borderWidth: 1,
    borderColor: palette.warningBorder,
    gap: 6,
  },
  hintTitle: {
    color: palette.warning,
    fontSize: 13,
    fontWeight: '800',
  },

  feedbackSheet: {
    padding: 18,
    borderRadius: radius.xl,
    borderWidth: 1,
    ...webGlassBlur(20, 170),
    ...glassShadow,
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
    gap: 10,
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
    gap: 6,
  },
  verdictTitle: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '800',
  },
  verdictOk: {
    color: palette.success,
  },
  verdictErr: {
    color: palette.error,
  },
  verdictConf: {
    color: palette.inkSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  metaNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 2,
  },
  metaNoteText: {
    flex: 1,
    minWidth: 180,
    color: palette.inkSecondary,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
  },
  bookmarkChip: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.80)',
    borderWidth: 1,
    borderColor: palette.glassRim,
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

  debugCard: {
    paddingVertical: 4,
    paddingHorizontal: 16,
    borderRadius: radius.lg,
    gap: space.sm,
    marginTop: 4,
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
    gap: 6,
  },
  debugTitle: {
    color: palette.inkSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  debugModeText: {
    color: palette.inkMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  debugToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  debugToggle: {
    color: palette.inkSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  debugBody: {
    paddingBottom: 12,
    gap: 12,
  },
  debugMetaRow: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 10,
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
    borderTopWidth: 1,
    borderColor: palette.borderSubtle,
  },
  candidateName: {
    color: palette.ink,
    fontSize: 13,
    fontWeight: '500',
  },
  candidateProb: {
    color: palette.cerulean,
    fontSize: 13,
    fontWeight: '700',
  },

  completionCard: {
    padding: 24,
    borderRadius: radius.xxl,
  },
  completionBody: {
    gap: 18,
  },
  helperText: {
    color: palette.inkSecondary,
    fontSize: 14,
    lineHeight: 22,
  },
  completionHero: {
    paddingVertical: 14,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: palette.borderSubtle,
    gap: 4,
  },
  completionBig: {
    color: palette.primary,
    fontSize: 48,
    lineHeight: 54,
    fontWeight: '800',
    letterSpacing: -1,
  },
  completionBigLabel: {
    color: palette.inkSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  completionStrip: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  completionStripSecondary: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderColor: palette.borderSubtle,
  },
  completionCell: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  completionDivider: {
    width: 1,
    height: 30,
    backgroundColor: palette.borderSubtle,
  },
  completionValue: {
    color: palette.ink,
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '800',
  },
  completionActions: {
    gap: 10,
  },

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
    gap: 8,
    borderRadius: 28,
    backgroundColor: palette.surfaceDock,
    backgroundImage: palette.surfaceDockGradient,
    borderWidth: 1,
    borderColor: palette.glassRim,
    borderTopColor: palette.glassRimTop,
    ...webGlassBlur(26, 190),
    ...dockShadow,
  },
  confDockInner: {
    gap: 8,
    paddingTop: 2,
  },
  confPrompt: {
    textAlign: 'center',
    color: palette.inkMuted,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
  confPromptReady: {
    color: palette.primary,
  },
  confRow: {
    flexDirection: 'row',
    gap: 8,
  },
  confFlex: {
    flex: 1,
  },
  confBtn: {
    minHeight: 58,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    overflow: 'hidden',
  },
  confBtnGuess: {
    backgroundColor: palette.warningContainer,
    borderColor: palette.warningBorder,
    borderTopColor: palette.glassRimTop,
  },
  confBtnUnsure: {
    backgroundColor: palette.ceruleanContainer,
    borderColor: palette.ceruleanBorder,
    borderTopColor: palette.glassRimTop,
  },
  confBtnSure: {
    backgroundColor: palette.primaryContainer,
    borderColor: palette.primaryBorder,
    borderTopColor: palette.glassRimTop,
  },
  confBtnDisabled: {
    backgroundColor: 'rgba(226, 239, 237, 0.66)',
    backgroundImage: 'none',
    borderColor: palette.borderSubtle,
    borderTopColor: palette.borderSubtle,
    boxShadow: 'none',
    opacity: 0.72,
  },
  confLabel: {
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '800',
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
