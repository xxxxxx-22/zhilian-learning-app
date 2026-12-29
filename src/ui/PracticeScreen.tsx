import { useContext, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, Vibration, View, useWindowDimensions } from 'react-native';
import { buildTrail, confidenceLabels, isHighConfWrong, isLowConfCorrect, summarizeByRole } from '../learning';
import type { Feedback, NextQuestion, QuestionView } from '../online';
import type { Attempt, Confidence, EditQuestion, Option, QuestionInput } from '../practice';
import { PracticeTrail, TrailReview } from './PracticeTrail';
import { AnimatedReveal, GlassButton, MarkedTitle, NoticeBanner, StatusChip, TimerPill } from './components';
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
  backLabel, onBack, busy, title, timer, action, progress, children, footer,
}: {
  backLabel: string;
  onBack: () => void;
  busy?: boolean;
  title: string;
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
        <Text style={[type.subtitle, styles.headerTitle, tabularNums]}>{title}</Text>
        {timer}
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
  question, input, cue, locked, onSelect, onToggleHint, correctOption, decision, children,
}: {
  question: QuestionView;
  input: QuestionInput;
  cue?: ReactNode;
  locked: boolean;
  onSelect: (option: Option) => void;
  onToggleHint: () => void;
  correctOption?: Option;
  decision?: NextQuestion;
  children?: ReactNode;
}) {
  const reduceMotion = useContext(ReduceMotion);
  const compact = useWindowDimensions().height < 730;
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const { selectedOption, hintOpen } = input;
  const [focus, setFocus] = useState<Option | null>(null);
  const feedbackShown = useRef(false);

  // Start at the explanation, even when it is longer than the viewport.
  function reveal(y: number) {
    requestAnimationFrame(() => scroll.current?.scrollTo({ y: Math.max(0, y - 12), animated: !reduceMotion }));
  }

  return (
    <ScrollView ref={scroll} style={styles.scroller} contentContainerStyle={[styles.content, compact && styles.compact]}>
      <View style={styles.meta}>
        <Text style={[type.subtitle, styles.primary]}>
          {knowledgeShortNames[question.knowledge_point]} · {question.difficulty_level === 1 ? '基础' : '进阶'}
        </Text>
      </View>
      {cue}
      <Text accessibilityRole="header" style={[styles.stem, compact && styles.compactStem]}>{question.stem}</Text>

      <View accessibilityRole="radiogroup" accessibilityLabel="单选题选项" style={[styles.options, compact && styles.compact]}>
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
                styles.option, compact && styles.compactOption,
                color && {
                  borderColor: color,
                  borderWidth: 2,
                  paddingHorizontal: 11,
                  paddingVertical: compact ? 5 : 10,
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
              <View style={styles.optionIcon}>
                {selected && !correctOption && <CheckIcon color={palette.primary} size={21} />}
                {correct && <CheckIcon color={palette.success} size={21} />}
                {wrong && <CloseIcon color={palette.error} size={21} />}
              </View>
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
            <BulbIcon color={palette.primary} size={24} />
            <Text style={[type.subtitle, styles.primary]}>{hintOpen ? '收起提示' : '查看提示'}</Text>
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
      {correctOption && decision && <RecommendationPanel decision={decision} reveal={reveal} />}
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

function RecommendationPanel({ decision, reveal }: { decision: NextQuestion; reveal: (y: number) => void }) {
  const [expanded, setExpanded] = useState(false);
  const currentId = decision.question?.id;
  const examples = expanded ? [...decision.candidates]
    .sort((a, b) => Number(b.question_id === currentId) - Number(a.question_id === currentId))
    .slice(0, 5) : [];

  return (
    <View style={styles.reason} onLayout={event => {
      if (expanded) reveal(event.nativeEvent.layout.y);
    }}>
      <MarkedTitle>为什么练这题</MarkedTitle>
      <Text style={type.body}>{formatReasonLabel(decision.decision_reason)}</Text>
      <Pressable accessibilityRole="button" aria-expanded={expanded}
        onPress={() => setExpanded(current => !current)}
        style={({ pressed }) => [styles.reasonToggle, pressed && styles.pressed]}>
        <Text style={[type.label, styles.primary]}>{expanded ? '收起选题依据' : '查看选题依据'}</Text>
        <ChevronIcon color={palette.primary} direction={expanded ? 'up' : 'down'} />
      </Pressable>
      {expanded && (
        <AnimatedReveal style={styles.breakdown}>
          <Text style={type.subtitle}>{modeLabels[decision.mode]}</Text>
          {decision.predicted_prob !== null ? (
            <Text style={type.label}>
              答题前，系统估计你有 {formatAccuracy(decision.predicted_prob)} 的机会答对本题。这个数值只用于选题，不代表掌握程度。
            </Text>
          ) : <Text style={type.label}>本题按规则选出，没有使用模型预测。</Text>}
          {decision.candidates.length > 1 && (
            <View style={styles.candidateList}>
              <Text style={type.caption}>共 {decision.candidates.length} 道可选，展示本题和另外 {examples.length - 1} 道</Text>
              {examples.map(candidate => (
                <View key={candidate.question_id} style={styles.candidateRow}>
                  <Text style={[styles.candidateName, candidate.question_id === currentId && styles.primary]}>
                    {knowledgeShortNames[candidate.knowledge_point]} · {candidate.difficulty_level === 1 ? '基础' : '进阶'}
                    {candidate.question_id === currentId ? ' · 本题' : ''}
                  </Text>
                  {candidate.predicted_prob !== null && (
                    <Text style={[styles.candidateProb, tabularNums]}>{formatAccuracy(candidate.predicted_prob)}</Text>
                  )}
                </View>
              ))}
            </View>
          )}
        </AnimatedReveal>
      )}
    </View>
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
  attempts,
  responseTime,
  decision,
  previousConfidence = null,
  showTimer = true,
  haptics = true,
  bookmarked = false,
  onToggleBookmark,
  onReviewMistakes,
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
  attempts: readonly Attempt[];
  responseTime?: number;
  decision?: NextQuestion;
  previousConfidence?: Confidence | null;
  showTimer?: boolean;
  haptics?: boolean;
  bookmarked?: boolean;
  onToggleBookmark?: (id: string) => void;
  onReviewMistakes?: () => void;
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
  const steps = buildTrail(attempts);
  const doneBase = baseCompleted ?? steps.length;
  const next = finished ? null : submitted ? feedback?.next_role : role;
  const isLast = feedback?.session_complete ?? (!isFollowup && doneBase + (submitted ? 1 : 0) >= total);
  const nextLabel = isLast
    ? '查看本轮结果'
    : feedback?.next_role === 'variant'
      ? '进入巩固变式'
      : feedback?.next_role === 'probe'
        ? '进入反例探针'
        : '下一题';
  const primaryLabel = busy ? '正在处理…' : actionLabel ?? (finished ? '再练一次' : nextLabel);
  const totalAnswered = attempts.length;
  const correctCount = attempts.filter(item => item.is_correct).length;
  const roundWrongCount = totalAnswered - correctCount;
  const roundHighConfWrongCount = attempts.filter(isHighConfWrong).length;
  const roundAverageTimeMs = totalAnswered ? attempts.reduce((sum, item) => sum + item.response_time_ms, 0) / totalAnswered : null;
  const { base: baseStat, variant: variantStat, probe: probeStat } = summarizeByRole(attempts);
  const followupCompleted = variantStat.count + probeStat.count;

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
      title={finished ? '本轮结果' : isFollowup ? `第 ${position} 题的追问` : `主干 ${position} / ${total}`}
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
      progress={question && <PracticeTrail steps={steps} total={total} next={next} compact />}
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
          input={input}
          locked={optionsLocked}
          onSelect={option => {
            vibrate(10);
            onEdit({ type: 'select', option });
          }}
          onToggleHint={() => onEdit({ type: 'toggleHint' })}
          correctOption={feedback?.correct_option}
          decision={decision}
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
        </QuestionBody>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View aria-live="polite" style={styles.completionBody}>
            <MarkedTitle large>本轮完成</MarkedTitle>
            <Text style={type.body}>完成 {total} 道主干题{followupCompleted ? `，另答了 ${followupCompleted} 道追问` : ''}。</Text>
            <View style={styles.completionCard}>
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
            </View>
            <TrailReview steps={steps} />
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
    paddingVertical: space.xs,
    marginHorizontal: -10,
  },
  headerTitle: { flex: 1, textAlign: 'center', marginRight: 6 },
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
  compactStem: { fontSize: 19, lineHeight: 28 },
  compact: { gap: 8, paddingTop: 4 },
  compactOption: { minHeight: touchMin, paddingVertical: 6, gap: 9 },
  optionIcon: { width: 21 },
  options: { gap: space.md, paddingTop: space.sm },
  option: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surfaceOption,
  },
  letterCircle: {
    minWidth: 34,
    minHeight: 34,
    borderWidth: 1.5,
    borderRadius: radius.pill,
    borderColor: palette.inkSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: { ...type.subtitle, fontSize: 18, lineHeight: 24 },
  optionText: { ...type.body, flex: 1, fontSize: 18, lineHeight: 27, fontWeight: '600' },
  hintButton: {
    alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', minHeight: touchMin,
    gap: space.sm, borderRadius: radius.sm, paddingHorizontal: 2,
  },
  hint: {
    backgroundColor: palette.warningContainer,
    borderRadius: radius.sm,
    padding: space.lg,
  },
  details: { gap: space.md },
  explanation: { borderRadius: radius.md, padding: space.lg },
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
  reason: { paddingTop: space.sm, gap: space.sm },
  reasonToggle: { minHeight: touchMin, flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start' },
  breakdown: { padding: space.lg, borderRadius: radius.md, backgroundColor: palette.surfaceModel, gap: space.sm },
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
  completionBody: { gap: space.sm },
  completionCard: { gap: space.xs },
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
    borderColor: palette.primary,
    borderWidth: 1.3,
  },
  disabled: { backgroundColor: palette.disabledSurface, borderColor: palette.disabledBorder },
  disabledLabel: { color: palette.inkMuted },
  confLabel: { ...type.subtitle, color: palette.primaryDeep, fontSize: 15, textAlign: 'center' },
  pressed: { backgroundColor: palette.primaryContainer },
  focused: { outlineWidth: 2, outlineOffset: -5, outlineStyle: 'solid', outlineColor: palette.focus },
});
