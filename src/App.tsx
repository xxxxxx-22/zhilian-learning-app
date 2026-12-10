import { createContext, useCallback, useContext, useEffect, useReducer, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, BackHandler, Image, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View, type ImageStyle } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { knowledgeNames, summarizeAttempts } from './learning';
import { apiUrl, latestPredictions, useOnlinePractice, type Feedback, type NextQuestion, type OnlineAttempt, type QuestionView } from './online';
import { reducePractice, startPractice, type Attempt, type EditQuestion, type Option, type QuestionInput } from './practice';
import { questions } from './questions';

const options: Option[] = ['A', 'B', 'C', 'D'];
const probabilityArt = require('../assets/probability-glass.jpg');
const ReduceMotion = createContext(true);
type Screen = 'entry' | 'home' | 'practice' | 'overview';

const color = {
  background: '#E8F2F1',
  surface: '#FFFFFF',
  ink: '#102D31',
  secondary: '#426067',
  border: '#C7DFDB',
  accent: '#075E51',
  accentLight: '#DDF5EC',
  focus: '#00796B',
  error: '#962F3E',
  errorLight: '#FCEDEF',
};

function Brand() {
  return (
    <View style={styles.brandLockup}>
      <View aria-hidden style={styles.brandMark}>
        <View style={[styles.brandRing, styles.brandRingLeft]} />
        <View style={[styles.brandRing, styles.brandRingRight]} />
      </View>
      <Text style={styles.brand}>知练</Text>
    </View>
  );
}

function Timer({ startedAt, responseTime }: { startedAt: number; responseTime?: number }) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (responseTime !== undefined) return;
    const update = () => setElapsedSeconds(Math.floor((performance.now() - startedAt) / 1000));
    update();
    const interval = setInterval(update, 250);
    return () => clearInterval(interval);
  }, [startedAt, responseTime]);

  const seconds = responseTime === undefined ? elapsedSeconds : Math.floor(responseTime / 1000);
  const minutesDisplay = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secondsDisplay = String(seconds % 60).padStart(2, '0');
  return <Text style={styles.timer}>用时 {minutesDisplay}:{secondsDisplay}</Text>;
}

function ActionButton({ label, onPress, disabled = false, secondary = false }: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
}) {
  const reduceMotion = useContext(ReduceMotion);
  const scale = useRef(new Animated.Value(1)).current;
  const [focused, setFocused] = useState(false);

  function settle(toValue: number) {
    if (reduceMotion) {
      scale.setValue(1);
      return;
    }
    Animated.spring(scale, {
      toValue, speed: 34, bounciness: 4, isInteraction: false, useNativeDriver: Platform.OS !== 'web',
    }).start();
  }

  return (
    <Animated.View style={[styles.actionFrame, { transform: [{ scale }] }]}>
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPress={onPress}
        onPressIn={() => settle(0.975)}
        onPressOut={() => settle(1)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        android_ripple={{ color: secondary ? '#12675421' : '#FFFFFF2E' }}
        style={({ pressed }) => [
          styles.actionButton, secondary && styles.secondaryButton, disabled && styles.actionDisabled,
          pressed && styles.pressed, focused && styles.focused,
        ]}
      >
        <Text style={[styles.actionLabel, secondary && styles.secondaryLabel, disabled && styles.actionLabelDisabled]}>
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

function PageLink({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      android_ripple={{ color: '#12675421' }}
      style={({ pressed }) => [styles.navButton, pressed && styles.pressed, focused && styles.focused]}
    >
      <Text style={styles.navLabel}>{label}</Text>
    </Pressable>
  );
}

function formatAccuracy(accuracy: number | null) {
  return accuracy === null ? '—' : `${Math.round(accuracy * 100)}%`;
}

function RequestNotice({ error }: { error: string }) {
  return error ? (
    <Text accessibilityRole="alert" aria-live="polite" style={[styles.bodyText, styles.requestError]}>{error}</Text>
  ) : null;
}

function Overview({ attempts, backLabel, onBack, predictions = [], busy = false, error = '', onRetry }: {
  attempts: readonly Attempt[];
  backLabel: string;
  onBack: () => void;
  predictions?: readonly OnlineAttempt[];
  busy?: boolean;
  error?: string;
  onRetry?: () => void;
}) {
  const summary = summarizeAttempts(attempts);
  const metrics = [
    { label: '累计答题', value: `${summary.count} 题` },
    { label: '总正确率', value: formatAccuracy(summary.accuracy) },
    { label: '近 5 题正确率', value: formatAccuracy(summary.recentAccuracy) },
    {
      label: '平均耗时',
      value: summary.averageTimeMs === null ? '—' : `${(summary.averageTimeMs / 1000).toFixed(1)} 秒`,
    },
  ];

  return (
    <>
      <View style={styles.header}>
        <View style={styles.navRow}>
          <Brand />
          <PageLink label={backLabel} onPress={onBack} disabled={busy} />
        </View>
        <Text accessibilityRole="header" style={styles.title}>学习概览</Text>
      </View>
      {busy && <Text aria-live="polite" style={styles.progressText}>正在更新作答记录…</Text>}
      <RequestNotice error={error} />
      {error && onRetry && <ActionButton label="重新加载" onPress={onRetry} secondary />}
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.stem}>实际表现</Text>
        <View style={styles.metricGrid}>
          {metrics.map(({ label, value }) => (
            <View key={label} style={[styles.metric, label === '总正确率' && styles.metricHighlight]}>
              <Text style={styles.progressText}>{label}</Text>
              <Text style={styles.metricValue}>{value}</Text>
            </View>
          ))}
        </View>
        <Text accessibilityRole="header" style={styles.sectionTitle}>知识点正确率</Text>
        <View>
          {summary.knowledgePoints.map(({ name, count, accuracy }) => (
            <View key={name} style={styles.knowledgeRow}>
              <Text style={styles.bodyText}>{name}</Text>
              <Text style={styles.progressText}>{count ? `${formatAccuracy(accuracy)} · ${count} 题` : '未作答'}</Text>
              <View aria-hidden style={styles.knowledgeTrack}>
                <View style={[styles.progress, { width: `${(accuracy ?? 0) * 100}%` }]} />
              </View>
            </View>
          ))}
        </View>
      </View>
      <View style={[styles.card, styles.modelCard]}>
        <Text accessibilityRole="header" style={styles.stem}>模型估计</Text>
        {predictions.length ? (
          <>
            <Text style={styles.progressText}>以下为各知识点最近一次答题前的预测正确率。</Text>
            {predictions.map(prediction => (
              <View key={prediction.knowledge_point} style={styles.knowledgeRow}>
                <Text style={styles.bodyText}>{knowledgeNames[prediction.knowledge_point]}</Text>
                <Text style={styles.progressText}>{formatAccuracy(prediction.predicted_prob)}</Text>
              </View>
            ))}
          </>
        ) : <Text style={styles.progressText}>暂无预测</Text>}
      </View>
    </>
  );
}

export default function App() {
  const [reduceMotion, setReduceMotion] = useState(true);

  useEffect(() => {
    if (Platform.OS === 'web') document.documentElement.lang = 'zh-CN';
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (active) setReduceMotion(enabled);
    }, () => {});
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      active = false;
      listener?.remove();
    };
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <ReduceMotion.Provider value={reduceMotion}>
        <SafeAreaView style={styles.screen}>{apiUrl ? <OnlineApp /> : <OfflineApp />}</SafeAreaView>
      </ReduceMotion.Provider>
    </SafeAreaProvider>
  );
}

function Landing({ title, heading, account, detail, children, below }: {
  title: string;
  heading: string;
  account?: ReactNode;
  detail?: string;
  children: ReactNode;
  below?: ReactNode;
}) {
  return (
    <>
      <View style={styles.header}>
        <View style={styles.navRow}>
          <Brand />
          {account}
        </View>
        <Text accessibilityRole="header" style={styles.title}>{title}</Text>
      </View>
      <View style={styles.coverCard}>
        <View style={styles.cover}>
          <Image source={probabilityArt} style={styles.coverImage} resizeMode="cover" accessible={false} />
        </View>
        <View style={styles.coverContent}>
          <Text accessibilityRole="header" style={styles.coverTitle}>{heading}</Text>
          {detail && <Text style={styles.progressText}>{detail}</Text>}
          {children}
        </View>
      </View>
      {below}
    </>
  );
}

function OfflineApp() {
  const [practice, dispatch] = useReducer(reducePractice, undefined, () => startPractice(performance.now()));
  const [screen, setScreen] = useState<Screen>('entry');
  const pausedAt = useRef<number | null>(practice.startedAt);
  const overviewBack = useRef<'home' | 'practice'>('home');

  const openScreen = useCallback((next: Screen) => {
    const now = performance.now();
    if (screen === 'practice' && next !== 'practice') pausedAt.current = now;
    if (next === 'practice' && pausedAt.current !== null) {
      dispatch({ type: 'resume', pausedFor: now - pausedAt.current });
      pausedAt.current = null;
    }
    if (next === 'overview' && (screen === 'home' || screen === 'practice')) overviewBack.current = screen;
    setScreen(next);
  }, [screen]);

  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === 'entry') return false;
      openScreen(screen === 'overview' ? overviewBack.current : screen === 'practice' ? 'home' : 'entry');
      return true;
    });
    return () => listener.remove();
  }, [screen, openScreen]);

  const practiceLabel = practice.questionIndex === questions.length ? '查看本轮结果'
    : practice.attempts.length > practice.roundStartIndex || practice.selectedOption ? '继续练习' : '开始练习';

  if (screen === 'practice') {
    const question = questions[practice.questionIndex];
    const attempts = practice.attempts.slice(practice.roundStartIndex);
    const attempt = attempts[practice.questionIndex];
    return (
      <PracticeScreen
        input={practice}
        question={question ?? null}
        feedback={question && attempt ? { attempt, correct_option: question.correct_option, explanation: question.explanation } : null}
        step={practice.questionIndex + 1}
        total={questions.length}
        completed={attempts.length}
        correctCount={attempts.filter(item => item.is_correct).length}
        onEdit={dispatch}
        onAdvance={() => dispatch({ type: !question ? 'restart' : attempt ? 'next' : 'submit', now: performance.now() })}
        onHome={() => openScreen('home')}
        onOverview={() => openScreen('overview')}
      />
    );
  }

  return (
    <ScrollView key={screen} contentContainerStyle={styles.scrollContent}>
      <View style={styles.column}>
        {screen === 'overview' ? (
          <Overview
            attempts={practice.attempts}
            backLabel={overviewBack.current === 'practice' ? '返回练习' : '返回首页'}
            onBack={() => openScreen(overviewBack.current)}
          />
        ) : (
          <Landing
            title={screen === 'entry' ? '本地测试账号' : '选择练习主题'}
            heading={screen === 'entry' ? '测试学员' : '概率基础'}
            detail={screen === 'home' ? `4 个知识点 · ${questions.length} 道单选题` : undefined}
            account={screen === 'home' && <Text style={styles.accountBadge}>测试学员</Text>}
            below={screen === 'home' && <ActionButton label="学习概览" onPress={() => openScreen('overview')} secondary />}
          >
            <ActionButton
              label={screen === 'entry' ? '使用测试账号进入' : practiceLabel}
              onPress={() => openScreen(screen === 'entry' ? 'home' : 'practice')}
            />
          </Landing>
        )}
      </View>
    </ScrollView>
  );
}

function OnlineApp() {
  const online = useOnlinePractice();
  const [code, setCode] = useState('');
  const { screen, round, history, back, busy, error } = online;

  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', back);
    return () => listener.remove();
  }, [back]);
  useEffect(() => {
    if (online.account) setCode('');
  }, [online.account]);

  if (screen === 'practice' && round) {
    const question = round.next.question;
    const label = round.stale ? '重新加载题目' : round.submission && !round.feedback ? '重试提交' : undefined;
    return (
      <PracticeScreen
        input={round.input}
        question={question}
        feedback={round.feedback}
        step={round.next.step_index}
        total={round.total}
        completed={question ? round.next.step_index - (round.feedback ? 0 : 1) : round.total}
        correctCount={history.filter(item => item.session_id === round.session_id && item.is_correct).length}
        responseTime={round.submission?.response_time_ms}
        decision={question ? round.next : undefined}
        locked={Boolean(round.submission)}
        busy={busy}
        error={error}
        actionLabel={label}
        onEdit={online.editAnswer}
        onAdvance={online.advance}
        onHome={back}
        onOverview={online.openOverview}
      />
    );
  }

  const canSignIn = Boolean(code.trim()) && !busy;
  const signIn = () => { if (canSignIn) void online.signIn(code); };
  return (
    <ScrollView key={screen} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      <View style={styles.column}>
        {screen === 'overview' ? (
          <Overview
            attempts={history}
            predictions={latestPredictions(history)}
            busy={busy}
            error={error}
            backLabel={online.overviewBack === 'practice' ? '返回练习' : '返回首页'}
            onBack={back}
            onRetry={() => { void online.refreshHistory(); }}
          />
        ) : screen === 'entry' ? (
          <Landing title="进入知练" heading="使用练习码登录">
            <TextInput
              accessibilityLabel="练习码"
              placeholder="输入分配的练习码"
              placeholderTextColor={color.secondary}
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
              editable={!busy}
              returnKeyType="go"
              value={code}
              onChangeText={setCode}
              onSubmitEditing={signIn}
              style={styles.codeInput}
            />
            <RequestNotice error={error} />
            <ActionButton label={busy ? '正在登录…' : '登录'} disabled={!canSignIn} onPress={signIn} />
          </Landing>
        ) : (
          <Landing
            title="选择练习主题"
            heading="概率基础"
            detail={round ? `4 个知识点 · ${round.total} 道单选题` : '4 个知识点 · 单选练习'}
            account={(
              <View style={styles.navLinks}>
                <Text style={styles.accountBadge}>{online.account?.name}</Text>
                <PageLink label="退出账号" onPress={back} disabled={busy} />
              </View>
            )}
            below={<ActionButton label="学习概览" onPress={online.openOverview} disabled={busy} secondary />}
          >
            <RequestNotice error={error} />
            <ActionButton
              label={busy ? '正在加载…' : round ? (round.next.question ? '继续练习' : '查看本轮结果') : '开始练习'}
              onPress={online.openPractice}
              disabled={busy}
            />
          </Landing>
        )}
      </View>
    </ScrollView>
  );
}

const modeNames = {
  collect_only: '采集模式',
  cold_start: '冷启动',
  model_active: '模型推荐',
};

function RecommendationPanel({ decision }: { decision: NextQuestion }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <View style={styles.progressCard}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={expanded ? '收起推荐详情' : '查看推荐详情'}
        accessibilityHint={modeNames[decision.mode]}
        aria-expanded={expanded}
        onPress={() => setExpanded(current => !current)}
        style={({ pressed }) => [styles.debugButton, pressed && styles.pressed]}
      >
        <Text style={styles.hintLabel}>{expanded ? '收起推荐详情' : '查看推荐详情'}</Text>
        <Text style={styles.progressText}>{modeNames[decision.mode]}</Text>
      </Pressable>
      {expanded && (
        <>
          <Text style={styles.progressText}>选题理由 {decision.decision_reason}</Text>
          <Text style={styles.progressText}>本题预测正确率 {formatAccuracy(decision.predicted_prob)}</Text>
          {decision.candidates.slice(0, 5).map(candidate => (
            <Text key={candidate.question_id} style={styles.progressText}>
              {knowledgeNames[candidate.knowledge_point]} · {candidate.difficulty_level === 1 ? '基础' : '进阶'} · {formatAccuracy(candidate.predicted_prob)}
            </Text>
          ))}
          {decision.candidates.length > 5 && <Text style={styles.progressText}>共 {decision.candidates.length} 道候选题</Text>}
        </>
      )}
    </View>
  );
}

function PracticeScreen({ input, question, feedback, step, total, completed, correctCount, responseTime, decision,
  locked = false, busy = false, error = '', actionLabel, onEdit, onAdvance, onHome, onOverview }: {
  input: QuestionInput;
  question: QuestionView | null;
  feedback: Feedback | null;
  step: number;
  total: number;
  completed: number;
  correctCount: number;
  responseTime?: number;
  decision?: NextQuestion;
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
  const reduceMotion = useContext(ReduceMotion);
  const feedbackOpacity = useRef(new Animated.Value(1)).current;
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
    feedbackOpacity.setValue(reduceMotion ? 1 : 0.55);
    const animation = Animated.timing(feedbackOpacity, {
      toValue: 1, duration: 170, isInteraction: false, useNativeDriver: Platform.OS !== 'web',
    });
    if (!reduceMotion) animation.start();
    const frame = requestAnimationFrame(() => scroll.current?.scrollToEnd({ animated: !reduceMotion }));
    return () => {
      cancelAnimationFrame(frame);
      animation.stop();
    };
  }, [hintOpen, submitted, feedbackOpacity, reduceMotion]);

  return (
    <>
      <ScrollView ref={scroll} contentContainerStyle={styles.scrollContent}>
        <View style={styles.column}>
          <View style={styles.header}>
            <View style={styles.navRow}>
              <Brand />
              <View style={styles.navLinks}>
                <PageLink label="首页" onPress={onHome} disabled={busy} />
                <PageLink label="学习概览" onPress={onOverview} disabled={busy} />
              </View>
            </View>
            <Text accessibilityRole="header" style={styles.title}>概率基础</Text>
            <View style={styles.progressCard}>
              <View style={styles.progressRow}>
                <Text style={styles.progressText}>
                  {finished ? `已完成 ${total} 题` : `第 ${step} 题 / 共 ${total} 题`}
                </Text>
                {question && <Timer key={step} startedAt={startedAt} responseTime={submitted?.response_time_ms ?? responseTime} />}
              </View>
              <View
                accessibilityRole="progressbar"
                accessibilityLabel="已完成题数"
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={completed}
                style={styles.track}
              >
                {Array.from({ length: total }, (_, index) => (
                  <View key={index} style={[
                    styles.progressSegment,
                    index < completed && styles.progressSegmentDone,
                    index === completed && styles.progressSegmentCurrent,
                  ]} />
                ))}
              </View>
            </View>
          </View>
          {decision && <RecommendationPanel decision={decision} />}

          {question ? (
            <View style={[styles.card, styles.questionCard]}>
              <View style={styles.questionInfo}>
                <Text style={styles.knowledge}>{knowledgeNames[question.knowledge_point]}</Text>
                <Text style={styles.difficulty}>{question.difficulty_level === 1 ? '基础' : '进阶'}</Text>
              </View>
              <Text accessibilityRole="header" style={styles.stem}>{question.stem}</Text>

              <View accessibilityRole="radiogroup" accessibilityLabel="单选题选项" style={styles.options}>
                {options.map((option) => {
                  const selected = selectedOption === option;
                  const correct = feedback?.correct_option === option;
                  const wrong = submitted && selected && !correct;
                  const select = () => onEdit({ type: 'select', option });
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
                      android_ripple={{ color: '#12675421' }}
                      onKeyDown={Platform.OS === 'web' && !optionsLocked ? (event) => {
                        if (!('key' in event) || event.key !== ' ') return;
                        event.preventDefault();
                        select();
                      } : undefined}
                      style={({ pressed }) => [
                        styles.option,
                        (selected || correct) && styles.optionSelected,
                        wrong && styles.optionWrong,
                        pressed && styles.pressed,
                        focusedOption === option && styles.focused,
                      ]}
                    >
                      <Text style={[styles.optionLetter, (selected || correct) && styles.letterSelected, wrong && styles.letterWrong]}>
                        {option}
                      </Text>
                      <Text style={styles.optionText}>{question.options[option]}</Text>
                      {correct && <Text style={styles.correctLabel}>正确</Text>}
                      {wrong && <Text style={styles.wrongLabel}>选错</Text>}
                      {!submitted && (
                        <View aria-hidden style={[styles.radio, selected && styles.radioSelected]}>
                          {selected && <View style={styles.radioDot} />}
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </View>

              {feedback ? (
                <Animated.View
                  aria-live="polite"
                  style={[styles.feedback, feedback.attempt.is_correct ? styles.correctFeedback : styles.wrongFeedback, { opacity: feedbackOpacity }]}
                >
                  <Text style={feedback.attempt.is_correct ? styles.correctLabel : styles.wrongLabel}>
                    {feedback.attempt.is_correct ? '回答正确' : `正确答案是 ${feedback.correct_option}`}
                  </Text>
                  <Text style={styles.bodyText}>{feedback.explanation}</Text>
                </Animated.View>
              ) : (
                <View>
                  <Pressable
                    accessibilityRole="button"
                    disabled={optionsLocked}
                    aria-expanded={hintOpen}
                    onPress={() => onEdit({ type: 'toggleHint' })}
                    style={({ pressed }) => [styles.hintButton, pressed && styles.pressed]}
                  >
                    <Text style={styles.hintLabel}>{hintOpen ? '收起提示' : '查看提示'}</Text>
                  </Pressable>
                  {hintOpen && (
                    <Animated.View style={[styles.feedback, { opacity: feedbackOpacity }]}>
                      <Text style={styles.bodyText}>{question.hint_text}</Text>
                    </Animated.View>
                  )}
                </View>
              )}
            </View>
          ) : (
            <View style={styles.card} aria-live="polite">
              <Text accessibilityRole="header" style={styles.stem}>练习完成</Text>
              <Text style={styles.bodyText}>答对 {correctCount} / {total} 题 · 正确率 {Math.round((correctCount / total) * 100)}%</Text>
            </View>
          )}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.actionRail}>
          <RequestNotice error={error} />
          <ActionButton
            disabled={needsAnswer || busy}
            onPress={onAdvance}
            label={busy ? '正在处理…' : actionLabel ?? (finished ? '再练一次' : submitted ? (step === total ? '查看结果' : '下一题') : '提交答案')}
          />
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.background,
    backgroundImage: 'radial-gradient(ellipse farthest-corner at 11% 0%, #CAEBE3 0%, transparent 72%), linear-gradient(148deg, #F8FCFB 15%, #E8F2F1 61%, #DFECF6 100%)',
  },
  scrollContent: { paddingHorizontal: 18, paddingTop: 14, paddingBottom: 20 },
  column: { width: '100%', maxWidth: 640, alignSelf: 'center', gap: 16 },
  header: { gap: 12 },
  navRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 4 },
  navLinks: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  navButton: {
    minHeight: 44, paddingHorizontal: 13, justifyContent: 'center', borderRadius: 22, overflow: 'hidden',
    backgroundColor: '#ECF9F6', backgroundImage: 'linear-gradient(160deg, #FFFFFF, #E5F3F0)',
    borderWidth: 1, borderColor: '#FFFFFF', boxShadow: '0px 3px 9px #1B544810',
  },
  navLabel: { color: color.accent, fontSize: 13, lineHeight: 19, fontWeight: '700' },
  brandLockup: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 9 },
  brandMark: {
    width: 35, height: 35, borderRadius: 13, backgroundColor: color.accent,
    backgroundImage: 'linear-gradient(146deg, #1B8877, #07574C)',
    borderWidth: 1, borderColor: '#FFFFFF80', boxShadow: '0px 4px 10px #125B5330',
  },
  brandRing: { position: 'absolute', width: 15, height: 15, top: 9, borderRadius: 8, borderWidth: 1.5 },
  brandRingLeft: { left: 6, borderColor: '#F5FFFC', backgroundColor: '#FFFFFF27' },
  brandRingRight: { left: 12, borderColor: '#C4F4E8', backgroundColor: '#9EF4E933' },
  brand: { color: color.ink, fontSize: 18, fontWeight: '800', letterSpacing: 1 },
  title: { color: color.ink, fontSize: 35, fontWeight: '800', lineHeight: 44 },
  accountBadge: {
    color: color.accent, backgroundColor: '#F6FFFC', borderWidth: 1, borderColor: '#FFFFFF',
    borderRadius: 16, paddingHorizontal: 11, paddingVertical: 5, fontSize: 13, lineHeight: 18, fontWeight: '700', alignSelf: 'center',
  },
  codeInput: {
    minHeight: 52, borderRadius: 15, borderWidth: 1, borderColor: color.border, backgroundColor: color.surface,
    color: color.ink, fontSize: 16, paddingHorizontal: 13, paddingVertical: 10,
  },
  requestError: { color: color.error, paddingHorizontal: 6, paddingVertical: 4 },
  coverCard: {
    borderRadius: 26, padding: 7, gap: 0, borderWidth: 1, borderColor: '#FFFFFF',
    backgroundColor: '#F8FCFA', backgroundImage: 'linear-gradient(154deg, #FFFFFF, #E9F5F2)',
    boxShadow: '0px 12px 30px #15494117',
  },
  cover: {
    width: '100%', aspectRatio: 1.5, maxHeight: 305, borderRadius: 20,
    backgroundColor: '#CEEDE7', overflow: 'hidden',
  },
  coverImage: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' } satisfies ImageStyle,
  coverContent: { padding: 15, paddingTop: 14, gap: 12 },
  coverTitle: { color: color.ink, fontSize: 27, lineHeight: 36, fontWeight: '800' },
  progressCard: {
    gap: 9, paddingHorizontal: 13, paddingVertical: 9, borderRadius: 16, borderWidth: 1, borderColor: '#FFFFFF',
    backgroundColor: '#F5FCFADE', backgroundImage: 'linear-gradient(148deg, #FFFFFFF2, #E6F5F2A8)',
  },
  debugButton: {
    minHeight: 44, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 5,
  },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 5 },
  progressText: { color: color.secondary, fontSize: 13, lineHeight: 20, fontWeight: '600' },
  timer: {
    color: color.accent, fontSize: 13, lineHeight: 18, fontWeight: '700', fontVariant: ['tabular-nums'],
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12, backgroundColor: '#DCFAEE',
  },
  track: { height: 5, flexDirection: 'row', gap: 4 },
  progressSegment: { flex: 1, borderRadius: 3, backgroundColor: '#D4E7E5' },
  progressSegmentDone: { backgroundColor: '#117A68' },
  progressSegmentCurrent: { backgroundColor: '#7AC7B5' },
  progress: { height: '100%', borderRadius: 3, backgroundColor: '#117A68' },
  card: {
    backgroundColor: '#F9FDFBF2',
    backgroundImage: 'linear-gradient(155deg, #FFFFFFF7, #F2F9F9D9)',
    borderColor: '#FFFFFF',
    borderWidth: 1,
    borderRadius: 25,
    padding: 17,
    gap: 14,
    boxShadow: '0px 10px 27px #1B4C4612',
  },
  questionCard: { backgroundColor: color.surface, backgroundImage: 'none' },
  modelCard: { backgroundColor: '#ECF5FB', backgroundImage: 'linear-gradient(148deg, #F7FCFF, #E6F1F5)' },
  metricGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  metric: {
    flexBasis: '46%', flexGrow: 1, padding: 12, gap: 5, borderRadius: 16,
    backgroundColor: '#EFF7F6', borderWidth: 1, borderColor: '#E2EFEC',
  },
  metricHighlight: { backgroundColor: '#DDF5EB', borderColor: '#C8EBDD' },
  metricValue: { color: color.ink, fontSize: 26, lineHeight: 34, fontWeight: '800', fontVariant: ['tabular-nums'] },
  sectionTitle: { color: color.ink, fontSize: 16, lineHeight: 24, fontWeight: '700' },
  knowledgeRow: {
    flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center',
    columnGap: 12, rowGap: 6, borderTopWidth: 1, borderColor: '#DFECEB', paddingVertical: 9,
  },
  knowledgeTrack: { width: '100%', height: 4, borderRadius: 3, backgroundColor: '#DDECE9' },
  questionInfo: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  knowledge: {
    color: color.accent, backgroundColor: color.accentLight, paddingHorizontal: 9, paddingVertical: 3,
    borderRadius: 12, fontSize: 12, lineHeight: 18, fontWeight: '700',
  },
  difficulty: {
    color: color.secondary,
    backgroundColor: color.background,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    fontSize: 12,
    lineHeight: 18,
  },
  stem: { color: color.ink, fontSize: 20, lineHeight: 30, fontWeight: '700' },
  options: { gap: 8 },
  option: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: color.border,
    borderRadius: 15,
    backgroundColor: '#F8FCFA',
    overflow: 'hidden',
  },
  optionSelected: { borderColor: color.accent, backgroundColor: color.accentLight },
  optionWrong: { borderColor: color.error, backgroundColor: color.errorLight },
  optionLetter: {
    color: color.secondary,
    backgroundColor: '#E6F3F1',
    borderRadius: 10,
    minWidth: 32,
    paddingHorizontal: 6,
    paddingVertical: 5,
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '700',
  },
  letterSelected: { color: color.surface, backgroundColor: color.accent },
  letterWrong: { color: color.surface, backgroundColor: color.error },
  optionText: { flex: 1, color: color.ink, fontSize: 16, lineHeight: 23 },
  radio: {
    width: 18, height: 18, borderWidth: 1.5, borderColor: '#719F98', borderRadius: 9,
    alignItems: 'center', justifyContent: 'center',
  },
  radioSelected: { borderColor: color.accent },
  radioDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.accent },
  hintButton: { alignSelf: 'flex-start', justifyContent: 'center', minHeight: 44, paddingHorizontal: 10, borderRadius: 14 },
  hintLabel: { color: color.accent, fontSize: 14, lineHeight: 21, fontWeight: '700', textDecorationLine: 'underline' },
  feedback: { padding: 12, gap: 6, backgroundColor: color.background, borderRadius: 13, borderLeftWidth: 3, borderColor: '#73ACA5' },
  correctFeedback: { backgroundColor: color.accentLight, borderColor: color.accent },
  wrongFeedback: { backgroundColor: color.errorLight, borderColor: color.error },
  correctLabel: { color: color.accent, fontSize: 14, lineHeight: 21, fontWeight: '700' },
  wrongLabel: { color: color.error, fontSize: 14, lineHeight: 21, fontWeight: '700' },
  bodyText: { color: color.ink, fontSize: 15, lineHeight: 24 },
  footer: { paddingHorizontal: 18, paddingBottom: 9, paddingTop: 5 },
  actionRail: {
    alignSelf: 'center', width: '100%', maxWidth: 640, padding: 6, borderRadius: 23,
    backgroundColor: '#F4FBF9', backgroundImage: 'linear-gradient(151deg, #FFFFFF, #E1F2EF)',
    borderWidth: 1, borderColor: '#FFFFFF', boxShadow: '0px 8px 22px #194F4922',
  },
  actionFrame: { alignSelf: 'center', width: '100%', maxWidth: 640 },
  actionButton: {
    minHeight: 52,
    paddingHorizontal: 12,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    borderWidth: 1,
    borderTopColor: '#45A893',
    borderColor: '#096355',
    backgroundColor: color.accent,
    backgroundImage: 'linear-gradient(160deg, #117967, #064C44)',
    overflow: 'hidden',
  },
  actionDisabled: { backgroundColor: '#DCEBE9', backgroundImage: 'none', borderColor: '#CFDFDD' },
  secondaryButton: {
    backgroundColor: '#F8FDFA', backgroundImage: 'linear-gradient(160deg, #FFFFFF, #EAF8F5)', borderColor: '#FFFFFF',
    boxShadow: '0px 5px 14px #1B544813',
  },
  actionLabel: { color: color.surface, fontSize: 16, lineHeight: 24, fontWeight: '700' },
  secondaryLabel: { color: color.accent },
  actionLabelDisabled: { color: color.secondary },
  pressed: { opacity: 0.85 },
  focused: { outlineColor: color.focus, outlineWidth: 2, outlineOffset: 2, outlineStyle: 'solid' },
});
