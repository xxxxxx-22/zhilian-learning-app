import { useContext, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, Vibration, View } from 'react-native';
import { confidenceLabels, isHighConfWrong, isLowConfCorrect, type RoleBreakdown } from '../learning';
import type { Feedback, NextQuestion, QuestionView } from '../online';
import type { Confidence, EditQuestion, Option, QuestionInput } from '../practice';
import { AnimatedReveal, GlassButton, GlassCard, GlassProgressBar, NoticeBanner, StatusChip, TimerPill } from './components';
import { ArrowIcon, BookmarkIcon, BulbIcon, CheckIcon, ChevronIcon, CloseIcon, StatsIcon } from './Icons';
import {
  ReduceMotion,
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
const confidenceTiers: Confidence[] = ['guess', 'unsure', 'sure'];

export function StudyPage({
  backLabel, onBack, busy, timer, action, progress, children, footer,
}: {
  backLabel: string;
  onBack: () => void;
  busy?: boolean;
  timer?: ReactNode;
  action?: ReactNode;
  progress: ReactNode;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          disabled={busy}
          onPress={onBack}
          android_ripple={{ color: palette.rippleTonal }}
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
        >
          <ArrowIcon color={palette.ink} size={25} direction="left" />
        </Pressable>
        <View style={styles.center}>{timer}</View>
        <View style={styles.iconButton}>{action}</View>
      </View>
      {progress}
      {children}
      <View style={styles.dock}>{footer}</View>
    </View>
  );
}

export function BookmarkButton({ active, onPress, compact }: {
  active: boolean;
  onPress: () => void;
  compact?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={active ? '取消收藏' : '收藏本题'}
      aria-pressed={active}
      onPress={onPress}
      android_ripple={{ color: palette.rippleTonal }}
      style={({ pressed }) => [compact ? styles.iconButton : styles.bookmark, pressed && styles.pressed]}
    >
      <BookmarkIcon color={active ? palette.primary : palette.ink} filled={active} size={compact ? 23 : 18} />
      {!compact && <Text style={[type.label, active && styles.primary]}>{active ? '已收藏' : '收藏'}</Text>}
    </Pressable>
  );
}

export function QuestionBody({
  question, position, input, cue, locked, onSelect, onToggleHint, correctOption, children,
}: {
  question: QuestionView;
  position: string;
  input: QuestionInput;
  cue?: ReactNode;
  locked: boolean;
  onSelect: (option: Option) => void;
  onToggleHint: () => void;
  correctOption?: Option;
  children?: ReactNode;
}) {
  const reduceMotion = useContext(ReduceMotion);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const { selectedOption, hintOpen } = input;
  const [focus, setFocus] = useState<Option | null>(null);
  const feedbackShown = useRef(false);

  // Start at the explanation, even when it is longer than the viewport.
  function reveal(y: number) {
    requestAnimationFrame(() => scroll.current?.scrollTo({ y: Math.max(0, y - 12), animated: !reduceMotion }));
  }

  return (
    <ScrollView ref={scroll} style={styles.scroller} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.meta}>
        <Text style={[type.subtitle, styles.primary]}>
          {knowledgeShortNames[question.knowledge_point]} · {question.difficulty_level === 1 ? '基础' : '进阶'}
        </Text>
        <Text style={[type.label, tabularNums]}>{position}</Text>
      </View>
      {cue}
      <Text accessibilityRole="header" style={styles.stem}>{question.stem}</Text>

      <View accessibilityRole="radiogroup" accessibilityLabel="单选题选项" style={styles.options}>
        {options.map(option => {
          const selected = selectedOption === option;
          const correct = correctOption === option;
          const wrong = Boolean(correctOption && selected && !correct);
          const color = correct ? palette.success : wrong ? palette.error : selected ? palette.primary : undefined;
          return (
            <Pressable
              key={option}
              accessibilityRole="radio"
              accessibilityLabel={`${option} ${question.options[option]}${correct ? '，正确答案' : wrong ? '，已选错' : ''}`}
              aria-checked={selected}
              disabled={locked}
              onPress={() => onSelect(option)}
              onFocus={() => setFocus(option)}
              onBlur={() => setFocus(null)}
              android_ripple={{ color: palette.rippleTonal }}
              onKeyDown={Platform.OS === 'web' && !locked ? event => {
                if (!('key' in event) || event.key !== ' ') return;
                event.preventDefault();
                onSelect(option);
              } : undefined}
              style={({ pressed }) => [
                styles.option,
                color && {
                  borderColor: color,
                  borderWidth: 2,
                  paddingHorizontal: 13,
                  paddingVertical: 10,
                  backgroundColor: correct ? palette.successContainer : wrong ? palette.errorContainer : palette.surfaceOptionSelected,
                },
                pressed && styles.pressed,
                focus === option && Platform.OS === 'web' && styles.focused,
              ]}
            >
              <View style={[styles.letterCircle, color && { borderColor: color, backgroundColor: color }]}>
                <Text style={[styles.letter, color && { color: palette.onPrimary }]}>{option}</Text>
              </View>
              <Text style={styles.optionText}>{question.options[option]}</Text>
              {correct && <CheckIcon color={palette.success} size={22} />}
              {wrong && <CloseIcon color={palette.error} size={22} />}
            </Pressable>
          );
        })}
      </View>

      {correctOption ? (
        <View
          key="feedback"
          style={styles.details}
          onLayout={event => {
            if (feedbackShown.current) return;
            feedbackShown.current = true;
            reveal(event.nativeEvent.layout.y);
          }}
        >
          {children}
        </View>
      ) : question.hint_text ? (
        <>
          <Pressable
            accessibilityRole="button"
            disabled={locked}
            aria-expanded={hintOpen}
            onPress={() => {
              onToggleHint();
              if (hintOpen) reveal(0);
            }}
            android_ripple={{ color: palette.rippleTonal }}
            style={({ pressed }) => [styles.hintButton, pressed && styles.pressed]}
          >
            <BulbIcon color={palette.ink} size={24} />
            <Text style={type.subtitle}>{hintOpen ? '收起提示' : '查看提示'}</Text>
          </Pressable>
          {hintOpen && (
            <View onLayout={event => reveal(event.nativeEvent.layout.y)}>
              <AnimatedReveal style={styles.hint}>
                <Text style={type.body}>{question.hint_text}</Text>
              </AnimatedReveal>
            </View>
          )}
        </>
      ) : null}
    </ScrollView>
  );
}

export function Explanation({ correct, title, explanation, bookmark, children }: {
  correct: boolean;
  title: string;
  explanation: string;
  bookmark?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <AnimatedReveal style={[styles.explanation, correct ? styles.correct : styles.wrong]}>
      <View aria-live="polite" style={styles.details}>
        <View style={styles.verdictRow}>
          <Text style={[type.subtitle, styles.verdict, { color: correct ? palette.success : palette.error }]}>
            {title}
          </Text>
          {bookmark}
        </View>
        {explanation ? <Text style={type.body}>{explanation}</Text> : null}
        {children}
      </View>
    </AnimatedReveal>
  );
}

function RecommendationPanel({ decision }: { decision: NextQuestion }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <GlassCard style={styles.debugCard}>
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
  const { selectedOption, startedAt } = input;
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
    ? `上一题${previousConfidence ? `选了「${confidenceLabels[previousConfidence]}」` : '答对了'}，换个问法再练一次。`
    : '上一题很有把握，试试这个反例。';
  const position = Math.min(total, doneBase + (isFollowup ? 0 : 1));
  const resultRows = [['主干题', baseStat], ['巩固变式', variantStat], ['反例探针', probeStat]] as const;

  return (
    <StudyPage
      onBack={onHome}
      backLabel="返回首页"
      busy={busy}
      timer={question && showTimer ? (
        <TimerPill
          key={questionId ?? step}
          startedAt={startedAt}
          responseTime={submitted?.response_time_ms ?? responseTime}
        />
      ) : null}
      action={(
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="学习概览"
          disabled={busy}
          onPress={onOverview}
          android_ripple={{ color: palette.rippleTonal }}
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
        >
          <StatsIcon color={palette.ink} size={24} />
        </Pressable>
      )}
      progress={<GlassProgressBar completed={progressValue} total={total} label="已完成主干题数" />}
      footer={(
        <>
          <NoticeBanner message={error} tone="error" />
          {showConfidenceDock ? (
            <>
              <Text aria-live="polite" style={[styles.prompt, !needsAnswer && styles.primary]}>
                {needsAnswer ? '先选择答案，再按把握度提交' : `已选 ${selectedOption}，点击把握度提交`}
              </Text>
              <View style={styles.confRow}>
                {confidenceTiers.map(tier => (
                  <Pressable
                    key={tier}
                    accessibilityRole="button"
                    accessibilityLabel={`以「${confidenceLabels[tier]}」提交答案`}
                    disabled={needsAnswer}
                    onPress={() => handleSubmitWithConfidence(tier)}
                    android_ripple={{ color: palette.rippleTonal }}
                    style={({ pressed }) => [
                      styles.confButton,
                      needsAnswer && styles.disabled,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={[styles.confLabel, needsAnswer && styles.disabledLabel]}>{confidenceLabels[tier]}</Text>
                  </Pressable>
                ))}
              </View>
            </>
          ) : (
            <GlassButton
              disabled={busy}
              onPress={() => {
                vibrate(14);
                onAdvance();
              }}
              label={primaryLabel}
              icon={!busy && submitted && !isLast ? <ArrowIcon color={palette.onPrimary} size={20} direction="right" /> : undefined}
            />
          )}
        </>
      )}
    >
      {question ? (
        <QuestionBody
          key={questionId ?? step}
          question={question}
          position={`主干 ${position} / ${total}`}
          input={input}
          locked={optionsLocked}
          onSelect={option => {
            vibrate(10);
            onEdit({ type: 'select', option });
          }}
          onToggleHint={() => onEdit({ type: 'toggleHint' })}
          correctOption={feedback?.correct_option}
          cue={isFollowup ? (
            <View style={styles.cue}>
              <StatusChip label={isVariant ? '追问 · 巩固变式' : '追问 · 反例探针'} tone={isVariant ? 'info' : 'probe'} />
              <Text style={styles.note}>{followupCue}</Text>
            </View>
          ) : null}
        >
          {feedback && (
            <Explanation
              correct={feedback.attempt.is_correct}
              title={feedback.attempt.is_correct ? '回答正确' : `回答有误 · 正确答案 ${feedback.correct_option}`}
              explanation={feedback.explanation}
              bookmark={onToggleBookmark && questionId ? (
                <BookmarkButton active={bookmarked} onPress={() => onToggleBookmark(questionId)} />
              ) : null}
            >
              {highConfWrong ? (
                <View style={styles.cue}>
                  <StatusChip label="值得复查" tone="review" />
                  <Text style={styles.note}>很有把握却答错了，已记入错题本。</Text>
                </View>
              ) : lowConfCorrect && feedback.next_role === 'variant' ? (
                <Text style={type.label}>下一题换个问法，巩固这个考点。</Text>
              ) : highConfProbeNext ? (
                <Text style={type.label}>下一题用一个反例检验你的理解。</Text>
              ) : lowConfCorrect ? (
                <Text style={type.label}>答对了但把握不高，可收藏后再练。</Text>
              ) : null}
              <Text style={type.caption}>
                {submitted?.confidence ? `${confidenceLabels[submitted.confidence]}  ·  ` : ''}
                本轮答对 {correctCount}/{totalAnswered} 题{followupCompleted ? `（含 ${followupCompleted} 道追问）` : ''}
              </Text>
            </Explanation>
          )}
          {submitted && decision ? <RecommendationPanel decision={decision} /> : null}
        </QuestionBody>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View aria-live="polite" style={styles.completionBody}>
            <Text accessibilityRole="header" style={type.display}>本轮完成</Text>
            <Text style={type.body}>完成 {total} 道主干题{followupCompleted ? `，另答了 ${followupCompleted} 道追问` : ''}。</Text>
            <GlassCard style={styles.completionCard}>
              <Text style={type.subtitle}>主干题正确率</Text>
              <Text style={[styles.completionBig, tabularNums]}>{formatAccuracy(baseStat.accuracy)}</Text>
              {resultRows.map(([label, stat]) => (
                <View key={label} style={styles.summaryRow}>
                  <Text style={type.label}>{label}</Text>
                  <Text style={[type.label, tabularNums]}>
                    {stat.count ? `答对 ${stat.correct} / ${stat.count}  ·  ${formatAccuracy(stat.accuracy)}` : '未作答'}
                  </Text>
                </View>
              ))}
            </GlassCard>
            <View style={styles.completionStrip}>
              <View style={styles.center}>
                <Text style={type.label}>值得复查</Text>
                <Text style={[type.title, roundHighConfWrongCount > 0 && { color: palette.review }]}>
                  {roundHighConfWrongCount} 题
                </Text>
              </View>
              <View style={styles.center}>
                <Text style={type.label}>平均耗时</Text>
                <Text style={type.title}>{roundAverageTimeMs === null ? '—' : `${(roundAverageTimeMs / 1000).toFixed(1)} 秒`}</Text>
              </View>
            </View>
            {roundWrongCount > 0 && onReviewMistakes ? (
              <GlassButton
                variant="tonal"
                label={`复盘本轮错题（${roundWrongCount} 题）`}
                onPress={onReviewMistakes}
                disabled={busy}
              />
            ) : null}
            <GlassButton label="查看学习概览" variant="ghost" onPress={onOverview} disabled={busy} />
          </View>
        </ScrollView>
      )}
    </StudyPage>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    width: '100%',
    alignSelf: 'center',
    maxWidth: 580,
    paddingHorizontal: space.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space.sm,
    marginHorizontal: -10,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  iconButton: {
    width: touchMin,
    height: touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
  },
  scroller: { flex: 1, marginTop: 8 },
  content: {
    gap: space.md,
    paddingTop: space.md,
    paddingBottom: space.xl,
    paddingHorizontal: 1,
  },
  meta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.xs,
  },
  primary: { color: palette.primary },
  cue: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
  note: { ...type.label, flexGrow: 1, flexBasis: 140 },
  stem: { ...type.title, fontSize: 22, lineHeight: 33 },
  options: { gap: space.md, paddingTop: space.sm },
  option: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: palette.inkSecondary,
    backgroundColor: palette.surfaceOption,
  },
  letterCircle: {
    minWidth: 34,
    minHeight: 34,
    borderWidth: 1.5,
    borderRadius: radius.pill,
    borderColor: palette.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: { ...type.subtitle, fontSize: 18, lineHeight: 24 },
  optionText: { ...type.body, flex: 1, fontSize: 18, lineHeight: 27, fontWeight: '600' },
  hintButton: {
    marginTop: space.sm,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: touchMin,
    paddingHorizontal: space.xl,
    gap: space.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: palette.inkSecondary,
  },
  hint: {
    backgroundColor: palette.warningContainer,
    borderRadius: radius.sm,
    borderLeftColor: palette.warningBright,
    borderLeftWidth: 4,
    padding: space.lg,
  },
  details: { gap: space.md },
  explanation: { borderRadius: radius.md, borderWidth: 1, padding: space.lg },
  correct: { backgroundColor: palette.successContainer, borderColor: palette.successBorder },
  wrong: { backgroundColor: palette.errorContainer, borderColor: palette.errorBorder },
  verdictRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs, flexWrap: 'wrap' },
  verdict: { flexGrow: 1, flexBasis: 155 },
  bookmark: {
    minHeight: touchMin,
    paddingHorizontal: 8,
    marginVertical: -8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    backgroundColor: palette.surfaceOption,
    borderColor: palette.borderSubtle,
    borderRadius: radius.sm,
    borderWidth: 1,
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
    flexShrink: 1,
    flexWrap: 'wrap',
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
    gap: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderColor: palette.borderSubtle,
  },
  debugMetaItem: {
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
    flex: 1,
    color: palette.ink,
    fontSize: 13,
    fontWeight: '500',
  },
  candidateProb: {
    color: palette.cerulean,
    fontSize: 13,
    fontWeight: '700',
  },


  completionBody: { gap: space.md },
  completionCard: { padding: space.lg, gap: space.sm },
  completionBig: {
    color: palette.primary,
    fontSize: 48,
    lineHeight: 54,
    fontWeight: '800',
    letterSpacing: -1,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    paddingTop: space.sm,
    borderTopColor: palette.borderSubtle,
    borderTopWidth: 1,
  },
  completionStrip: { flexDirection: 'row', paddingVertical: space.sm },
  dock: {
    gap: space.sm,
    paddingTop: space.md,
    paddingBottom: space.lg,
    borderTopWidth: 1,
    borderTopColor: palette.borderSubtle,
  },
  prompt: { ...type.label, textAlign: 'center' },
  confRow: { flexDirection: 'row', gap: space.sm },
  confButton: {
    flex: 1,
    minHeight: 52,
    borderRadius: radius.sm,
    paddingHorizontal: space.xs,
    paddingVertical: space.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.surfaceOption,
    borderColor: palette.ink,
    borderWidth: 1,
  },
  disabled: { backgroundColor: palette.disabledSurface, borderColor: palette.disabledBorder },
  disabledLabel: { color: palette.inkMuted },
  confLabel: { ...type.subtitle, fontSize: 15, textAlign: 'center' },
  pressed: { backgroundColor: palette.primaryContainer },
  focused: { outlineWidth: 2, outlineOffset: -5, outlineStyle: 'solid', outlineColor: palette.focus },
});
