import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, BackHandler, Platform, StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  clearCustomServer,
  clearStoredAccount,
  loadInitialServer,
  normalizeServerUrl,
  resolveDefaultServerUrl,
  saveModePreference,
  saveServerConfig,
  type AppMode,
  type ServerState,
} from './config';
import { isHighConfWrong, summarizeByRole, type KnowledgePoint } from './learning';
import { apiUrl, createApi, latestPredictions, useOnlinePractice } from './online';
import {
  getCurrentOfflineQuestion,
  getNextOfflineFollowup,
  reducePractice,
  startPractice,
  type Confidence,
  type ItemRole,
} from './practice';
import { questions } from './questions';
import { appStorage } from './storage';
import {
  buildReviewItems,
  defaultStudyData,
  getMistakeSummary,
  loadStudyData,
  saveStudyData,
  toggleId,
  updateMasteredIds,
  type ReviewQuestion,
  type StudyData,
  type StudyPreferences,
} from './study';
import { BottomNav, type MainTab } from './ui/BottomNav';
import { AmbientCanvas } from './ui/components';
import { DrillScreen } from './ui/DrillScreen';
import { FormulaScreen } from './ui/FormulaSheet';
import { EntryScreen, HomeScreen, type ServerConfig } from './ui/LandingScreens';
import { OverviewScreen } from './ui/OverviewScreen';
import { PracticeScreen } from './ui/PracticeScreen';
import { ProfileScreen } from './ui/ProfileScreen';
import { ReviewScreen, type ReviewPreset } from './ui/ReviewScreen';
import { ReduceMotion, palette } from './ui/tokens';

type OfflineScreen = 'entry' | MainTab | 'practice' | 'drill' | 'formulas';
type Boot = ServerState & { mode: AppMode };

const defaultServerUrl = resolveDefaultServerUrl(
  apiUrl,
  Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin : undefined,
);
const modeNames: Record<string, string> = { collect_only: '采集模式', auto: '自动模式' };

const WEB_SURFACE_CSS = `
html, body, #root { height: 100%; max-width: 100%; overflow-x: hidden; background: ${palette.canvas}; -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility; }
::selection { background: rgba(23, 154, 131, 0.22); color: ${palette.ink}; }
input, textarea { caret-color: ${palette.primary}; }
input:focus, button:focus-visible { outline-offset: 2px; }
::-webkit-scrollbar { width: 6px; height: 6px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: rgba(18, 92, 82, 0.20); border-radius: 999px; }
`;

function useStudyStore(scope: string) {
  const [data, setData] = useState<StudyData>(defaultStudyData);

  useEffect(() => {
    let active = true;
    loadStudyData(appStorage, scope).then(loaded => {
      if (active) setData(loaded);
    });
    return () => {
      active = false;
    };
  }, [scope]);

  const update = useCallback(
    (updater: (current: StudyData) => StudyData) => {
      setData(current => {
        const next = updater(current);
        void saveStudyData(appStorage, scope, next);
        return next;
      });
    },
    [scope],
  );

  const toggleBookmark = useCallback(
    (questionId: string) => {
      update(current => ({ ...current, bookmarks: toggleId(current.bookmarks, questionId) }));
    },
    [update],
  );

  // shortcut: masteredIds lacks timestamps, so cross-device newer misses are not auto-cleared; add timestamps if syncing study state.
  const markMastered = useCallback(
    (questionIds: string[]) => {
      if (!questionIds.length) return;
      update(current => {
        const next = updateMasteredIds(current.masteredIds, questionIds, []);
        return next === current.masteredIds ? current : { ...current, masteredIds: next };
      });
    },
    [update],
  );

  const unmarkMastered = useCallback(
    (questionIds: string[]) => {
      if (!questionIds.length) return;
      update(current => {
        const next = updateMasteredIds(current.masteredIds, [], questionIds);
        return next === current.masteredIds ? current : { ...current, masteredIds: next };
      });
    },
    [update],
  );

  const updatePreferences = useCallback(
    (patch: Partial<StudyPreferences>) => {
      update(current => ({ ...current, preferences: { ...current.preferences, ...patch } }));
    },
    [update],
  );

  const clearLocalStudy = useCallback(() => {
    update(current => ({ ...current, bookmarks: [], masteredIds: [] }));
  }, [update]);

  return { data, toggleBookmark, markMastered, unmarkMastered, updatePreferences, clearLocalStudy };
}

export default function App() {
  const [reduceMotion, setReduceMotion] = useState(true);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.lang = 'zh-CN';
      if (!document.getElementById('zhilian-surface-css')) {
        const style = document.createElement('style');
        style.id = 'zhilian-surface-css';
        style.textContent = WEB_SURFACE_CSS;
        document.head.appendChild(style);
      }
    }
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then(enabled => {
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
        <View style={styles.root}>
          <AmbientCanvas />
          <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={styles.screen}>
            <Root />
          </SafeAreaView>
        </View>
      </ReduceMotion.Provider>
    </SafeAreaProvider>
  );
}

function Root() {
  const [boot, setBoot] = useState<Boot | null>(null);

  useEffect(() => {
    let active = true;
    loadInitialServer(appStorage, defaultServerUrl).then(
      value => { if (active) setBoot(value); },
      () => { if (active) setBoot({ serverUrl: defaultServerUrl, isCustom: false, mode: defaultServerUrl ? 'online' : 'offline' }); },
    );
    return () => { active = false; };
  }, []);

  const testServer = useCallback(async (raw: string) => {
    const url = normalizeServerUrl(raw);
    if (!url) throw new Error('请输入服务地址。');
    try {
      const health = await createApi(url).health();
      const name = modeNames[health.mode] ?? health.mode;
      const version = health.version ? ` · v${health.version}` : '';
      return `连接成功 · ${name}${health.mode === 'auto' ? (health.model_loaded ? '（模型已加载）' : '（模型未加载）') : ''}${version}`;
    } catch (failure) {
      throw new Error(failure instanceof Error && failure.message ? failure.message : '无法连接练习服务。');
    }
  }, []);

  if (!boot) return null;

  const saveServer = async (raw: string) => {
    const next = await saveServerConfig(appStorage, raw, defaultServerUrl);
    if (next.serverUrl !== boot.serverUrl) await clearStoredAccount(appStorage).catch(() => {});
    setBoot({ ...next, mode: 'online' });
  };
  const resetServer = async () => {
    const next = await clearCustomServer(appStorage, defaultServerUrl);
    const mode: AppMode = next.serverUrl ? 'online' : 'offline';
    await saveModePreference(appStorage, mode).catch(() => {});
    await clearStoredAccount(appStorage).catch(() => {});
    setBoot({ ...next, mode });
  };
  const switchOffline = () => {
    void saveModePreference(appStorage, 'offline').catch(() => {});
    setBoot({ ...boot, mode: 'offline' });
  };

  const serverConfig: ServerConfig = {
    serverUrl: boot.serverUrl,
    defaultServerUrl,
    onTest: testServer,
    onSave: saveServer,
    onReset: resetServer,
    onSwitchOffline: switchOffline,
  };

  return boot.mode === 'online' && boot.serverUrl
    ? <OnlineApp serverUrl={boot.serverUrl} serverConfig={serverConfig} />
    : <OfflineApp serverConfig={serverConfig} />;
}

function OfflineApp({ serverConfig }: { serverConfig: ServerConfig }) {
  const [practice, dispatch] = useReducer(reducePractice, undefined, () => startPractice(performance.now()));
  const [screen, setScreen] = useState<OfflineScreen>('entry');
  const [drillItems, setDrillItems] = useState<ReviewQuestion[]>([]);
  const [reviewPreset, setReviewPreset] = useState<ReviewPreset | null>(null);
  const pausedAt = useRef<number | null>(practice.startedAt);
  const overviewBack = useRef<'home' | 'practice'>('home');
  const subBack = useRef<MainTab>('home');
  const screenRef = useRef<OfflineScreen>(screen);
  screenRef.current = screen;

  const study = useStudyStore('offline');
  const reviewItems = useMemo(() => buildReviewItems(practice.attempts), [practice.attempts]);
  const mistakeSummary = useMemo(
    () => getMistakeSummary(reviewItems, study.data.masteredIds),
    [reviewItems, study.data.masteredIds],
  );

  const openScreen = useCallback((next: OfflineScreen) => {
    const now = performance.now();
    if (screen === 'practice' && next !== 'practice') pausedAt.current = now;
    if (next === 'practice' && pausedAt.current !== null) {
      dispatch({ type: 'resume', pausedFor: now - pausedAt.current });
      pausedAt.current = null;
    }
    if (next === 'overview' && (screen === 'home' || screen === 'practice')) overviewBack.current = screen;
    setScreen(next);
  }, [screen]);

  const startDrill = useCallback((items: ReviewQuestion[], backTo: MainTab = 'review') => {
    if (!items.length) return;
    subBack.current = backTo;
    setDrillItems(items);
    openScreen('drill');
  }, [openScreen]);

  const inspectKp = useCallback((kp: KnowledgePoint) => {
    setReviewPreset({ tab: 'all', kp, onlyHighConfWrong: false, nonce: Date.now() });
    openScreen('review');
  }, [openScreen]);

  const inspectHighConfWrong = useCallback(() => {
    setReviewPreset({ tab: 'mistakes', kp: 'all', onlyHighConfWrong: true, nonce: Date.now() });
    openScreen('review');
  }, [openScreen]);

  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === 'entry' || screen === 'home') return false;
      if (screen === 'drill' || screen === 'formulas') openScreen(subBack.current);
      else if (screen === 'overview') openScreen(overviewBack.current);
      else openScreen('home');
      return true;
    });
    return () => listener.remove();
  }, [screen, openScreen]);

  useEffect(() => {
    const listener = AppState.addEventListener('change', state => {
      if (screenRef.current !== 'practice') return;
      if (state !== 'active') {
        if (pausedAt.current === null) pausedAt.current = performance.now();
      } else if (pausedAt.current !== null) {
        dispatch({ type: 'resume', pausedFor: performance.now() - pausedAt.current });
        pausedAt.current = null;
      }
    });
    return () => listener.remove();
  }, []);

  const currentQuestion = getCurrentOfflineQuestion(practice);
  const practiceLabel = !currentQuestion
    ? '查看本轮结果'
    : practice.attempts.length > practice.roundStartIndex || practice.selectedOption
      ? '继续练习'
      : '开始练习';

  if (screen === 'entry') {
    return <EntryScreen mode="offline" onSubmit={() => openScreen('home')} serverConfig={serverConfig} />;
  }

  if (screen === 'practice') {
    const attempts = practice.attempts.slice(practice.roundStartIndex);
    const slotIndex = practice.questionIndex + practice.followupCount;
    const attempt = attempts[slotIndex];
    const questionId = currentQuestion
      ? (currentQuestion.item_role === 'base' ? `probability-${practice.questionIndex + 1}` : currentQuestion.code)
      : undefined;
    const nextFollowup = currentQuestion && attempt ? getNextOfflineFollowup(currentQuestion, attempt) : null;
    const nextRole: ItemRole | null = nextFollowup
      ? nextFollowup.item_role
      : practice.questionIndex + 1 < questions.length
        ? 'base'
        : null;
    const baseCompleted = !currentQuestion
      ? questions.length
      : practice.activeFollowupCode
        ? practice.questionIndex + 1
        : practice.questionIndex;
    const followupCompleted = attempts.filter(item => item.item_role === 'variant' || item.item_role === 'probe').length;
    const previousConfidence = currentQuestion && currentQuestion.item_role !== 'base'
      ? attempts.filter(item => (item.item_role ?? 'base') === 'base').at(-1)?.confidence ?? null
      : null;
    const roundWrongAttempts = attempts.filter(item => !item.is_correct);
    const roundHighConfWrongCount = attempts.filter(isHighConfWrong).length;
    const roundByRole = summarizeByRole(attempts);
    const roundAverageTimeMs = attempts.length
      ? attempts.reduce((sum, item) => sum + item.response_time_ms, 0) / attempts.length
      : null;

    return (
      <PracticeScreen
        input={practice}
        question={currentQuestion}
        questionId={questionId}
        feedback={
          currentQuestion && attempt
            ? {
                attempt,
                correct_option: currentQuestion.correct_option,
                explanation: currentQuestion.explanation,
                next_role: nextRole,
                session_complete: nextRole === null,
              }
            : null
        }
        step={slotIndex + 1}
        total={questions.length}
        baseCompleted={baseCompleted}
        followupCompleted={followupCompleted}
        completed={attempts.length}
        correctCount={attempts.filter(item => item.is_correct).length}
        previousConfidence={previousConfidence}
        showTimer={study.data.preferences.showTimer}
        haptics={study.data.preferences.haptics}
        bookmarked={questionId ? study.data.bookmarks.includes(questionId) : false}
        onToggleBookmark={study.toggleBookmark}
        roundWrongCount={roundWrongAttempts.length}
        roundHighConfWrongCount={roundHighConfWrongCount}
        roundAverageTimeMs={roundAverageTimeMs}
        roundByRole={roundByRole}
        onReviewMistakes={() => startDrill(buildReviewItems(roundWrongAttempts), 'review')}
        onEdit={dispatch}
        onAdvance={(confidence?: Confidence | null) => {
          const now = performance.now();
          if (!currentQuestion) dispatch({ type: 'restart', now });
          else if (attempt) dispatch({ type: 'next', now });
          else {
            if (questionId && practice.selectedOption && practice.selectedOption !== currentQuestion.correct_option) {
              study.unmarkMastered([questionId]);
            }
            dispatch({ type: 'submit', now, confidence: confidence ?? null });
          }
        }}
        onHome={() => openScreen('home')}
        onOverview={() => openScreen('overview')}
      />
    );
  }

  if (screen === 'drill') {
    return (
      <DrillScreen
        items={drillItems}
        bookmarks={study.data.bookmarks}
        showTimer={study.data.preferences.showTimer}
        haptics={study.data.preferences.haptics}
        onToggleBookmark={study.toggleBookmark}
        onMastered={study.markMastered}
        onMissed={study.unmarkMastered}
        onExit={() => openScreen(subBack.current)}
      />
    );
  }

  if (screen === 'formulas') {
    return <FormulaScreen onBack={() => openScreen(subBack.current)} />;
  }

  if (screen === 'overview' && overviewBack.current === 'practice') {
    return (
      <OverviewScreen
        attempts={practice.attempts}
        highConfWrongCount={mistakeSummary.highConfWrongCount}
        backLabel="返回练习"
        onBack={() => openScreen('practice')}
      />
    );
  }

  const activeTab: MainTab = screen;

  return (
    <View style={styles.shell}>
      <View style={styles.tabBody}>
        {activeTab === 'home' ? (
          <HomeScreen
            accountName="测试学员"
            questionCountLabel={`4 个考点 · ${questions.length} 主干 + 追问`}
            practiceLabel={practiceLabel}
            attempts={practice.attempts}
            pendingMistakesCount={mistakeSummary.pendingMistakes.length}
            highConfWrongCount={mistakeSummary.highConfWrongCount}
            onStartPractice={() => openScreen('practice')}
            onOpenReview={() => openScreen('review')}
            onOpenFormulas={() => {
              subBack.current = 'home';
              openScreen('formulas');
            }}
          />
        ) : activeTab === 'review' ? (
          <ReviewScreen
            attempts={practice.attempts}
            bookmarks={study.data.bookmarks}
            masteredIds={study.data.masteredIds}
            preset={reviewPreset}
            onToggleBookmark={study.toggleBookmark}
            onStartDrill={items => startDrill(items, 'review')}
            onGoPractice={() => openScreen('practice')}
          />
        ) : activeTab === 'overview' ? (
          <OverviewScreen
            attempts={practice.attempts}
            highConfWrongCount={mistakeSummary.highConfWrongCount}
            onInspectKnowledgePoint={inspectKp}
            onInspectHighConfWrong={inspectHighConfWrong}
          />
        ) : (
          <ProfileScreen
            mode="offline"
            accountName="测试学员"
            attemptCount={practice.attempts.length}
            bookmarkCount={study.data.bookmarks.length}
            masteredCount={mistakeSummary.masteredCount}
            preferences={study.data.preferences}
            onUpdatePreferences={study.updatePreferences}
            onClearLocalStudy={study.clearLocalStudy}
            onSignOutOrEntry={() => openScreen('entry')}
          />
        )}
      </View>
      <BottomNav
        activeTab={activeTab}
        onSelect={tab => {
          if (tab === 'overview') overviewBack.current = 'home';
          openScreen(tab);
        }}
        pendingMistakesCount={mistakeSummary.pendingMistakes.length}
      />
    </View>
  );
}

type OnlineSubScreen =
  | null
  | { type: 'drill'; items: ReviewQuestion[]; backTab: MainTab }
  | { type: 'formulas'; backTab: MainTab };

function OnlineApp({ serverUrl, serverConfig }: { serverUrl: string; serverConfig: ServerConfig }) {
  const online = useOnlinePractice(serverUrl, appStorage);
  const [code, setCode] = useState('');
  const [tab, setTab] = useState<MainTab>('home');
  const [subScreen, setSubScreen] = useState<OnlineSubScreen>(null);
  const [reviewPreset, setReviewPreset] = useState<ReviewPreset | null>(null);
  const { screen, round, history, back, busy, error } = online;
  const timers = useRef({ pause: online.pauseTimer, resume: online.resumeTimer });
  timers.current = { pause: online.pauseTimer, resume: online.resumeTimer };

  const scope = `online:${serverUrl}:${online.account?.name ?? 'guest'}`;
  const study = useStudyStore(scope);
  const reviewItems = useMemo(() => buildReviewItems(history), [history]);
  const mistakeSummary = useMemo(
    () => getMistakeSummary(reviewItems, study.data.masteredIds),
    [reviewItems, study.data.masteredIds],
  );
  const lastFeedbackKeyRef = useRef<string | null>(null);
  useEffect(() => {
    const submitted = round?.feedback?.attempt;
    if (!submitted || submitted.is_correct) return;
    const key = `${submitted.session_id}:${submitted.step_index}`;
    if (lastFeedbackKeyRef.current === key) return;
    lastFeedbackKeyRef.current = key;
    study.unmarkMastered([submitted.question_id]);
  }, [round?.feedback?.attempt, study.unmarkMastered]);

  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (subScreen) {
        setSubScreen(null);
        return true;
      }
      if (screen === 'home') {
        if (tab !== 'home') {
          setTab('home');
          return true;
        }
        return false;
      }
      return back();
    });
    return () => listener.remove();
  }, [back, screen, tab, subScreen]);

  useEffect(() => {
    const listener = AppState.addEventListener('change', state => {
      if (state === 'active') timers.current.resume();
      else timers.current.pause();
    });
    return () => listener.remove();
  }, []);

  useEffect(() => {
    if (online.account) setCode('');
    else {
      setTab('home');
      setSubScreen(null);
    }
  }, [online.account]);

  if (screen === 'entry') {
    return (
      <EntryScreen
        mode="online"
        code={code}
        onChangeCode={setCode}
        onSubmit={() => {
          if (code.trim() && !busy) void online.signIn(code);
        }}
        busy={busy}
        error={error}
        restoring={online.restoring}
        serverConfig={serverConfig}
      />
    );
  }

  if (screen === 'practice' && round) {
    const question = round.next.question;
    const label = round.stale ? '重新加载题目' : round.submission && !round.feedback ? '重试提交' : undefined;
    const roundAttempts = history.filter(item => item.session_id === round.session_id);
    const liveFollowups = roundAttempts.filter(item => item.item_role === 'variant' || item.item_role === 'probe').length;
    const baseCompleted = round.next.base_completed ?? Math.max(
      0,
      roundAttempts.filter(item => (item.item_role ?? 'base') === 'base').length - (round.feedback && (question?.item_role ?? 'base') === 'base' ? 1 : 0),
    );
    const followupCompleted = Math.max(round.next.followup_completed ?? 0, liveFollowups);
    const previousConfidence = question && (question.item_role ?? 'base') !== 'base'
      ? roundAttempts.filter(item => (item.item_role ?? 'base') === 'base').at(-1)?.confidence ?? null
      : null;
    const roundWrongAttempts = roundAttempts.filter(item => !item.is_correct);
    const roundHighConfWrongCount = roundAttempts.filter(isHighConfWrong).length;
    const roundByRole = summarizeByRole(roundAttempts);
    const roundAverageTimeMs = roundAttempts.length
      ? roundAttempts.reduce((sum, item) => sum + item.response_time_ms, 0) / roundAttempts.length
      : null;

    return (
      <PracticeScreen
        input={round.input}
        question={question}
        questionId={question?.id}
        feedback={round.feedback}
        step={round.next.step_index}
        total={round.total}
        baseCompleted={baseCompleted}
        followupCompleted={followupCompleted}
        completed={roundAttempts.length}
        correctCount={roundAttempts.filter(item => item.is_correct).length}
        previousConfidence={previousConfidence}
        responseTime={round.submission?.response_time_ms}
        decision={question ? round.next : undefined}
        showTimer={study.data.preferences.showTimer}
        haptics={study.data.preferences.haptics}
        bookmarked={question ? study.data.bookmarks.includes(question.id) : false}
        onToggleBookmark={study.toggleBookmark}
        roundWrongCount={roundWrongAttempts.length}
        roundHighConfWrongCount={roundHighConfWrongCount}
        roundAverageTimeMs={roundAverageTimeMs}
        roundByRole={roundByRole}
        onReviewMistakes={() => {
          const drillList = buildReviewItems(roundWrongAttempts);
          back();
          if (drillList.length) setSubScreen({ type: 'drill', items: drillList, backTab: 'review' });
          setTab('review');
        }}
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

  if (screen === 'overview') {
    return (
      <OverviewScreen
        attempts={history}
        predictions={latestPredictions(history)}
        highConfWrongCount={mistakeSummary.highConfWrongCount}
        busy={busy}
        error={error}
        backLabel={online.overviewBack === 'practice' ? '返回练习' : '返回首页'}
        onBack={back}
        onRetry={() => {
          void online.refreshHistory();
        }}
      />
    );
  }

  if (subScreen?.type === 'formulas') {
    return <FormulaScreen onBack={() => setSubScreen(null)} />;
  }

  if (subScreen?.type === 'drill') {
    return (
      <DrillScreen
        items={subScreen.items}
        bookmarks={study.data.bookmarks}
        showTimer={study.data.preferences.showTimer}
        haptics={study.data.preferences.haptics}
        onToggleBookmark={study.toggleBookmark}
        onMastered={study.markMastered}
        onMissed={study.unmarkMastered}
        onExit={() => {
          setTab(subScreen.backTab);
          setSubScreen(null);
        }}
      />
    );
  }

  return (
    <View style={styles.shell}>
      <View style={styles.tabBody}>
        {tab === 'home' ? (
          <HomeScreen
            accountName={online.account?.name ?? ''}
            questionCountLabel={round ? `4 个考点 · ${round.total} 主干 + 追问` : '4 个考点 · 主干 + 追问'}
            practiceLabel={round ? (round.next.question ? '继续练习' : '查看本轮结果') : '开始练习'}
            attempts={history}
            pendingMistakesCount={mistakeSummary.pendingMistakes.length}
            highConfWrongCount={mistakeSummary.highConfWrongCount}
            busy={busy}
            error={error}
            onStartPractice={online.openPractice}
            onOpenReview={() => setTab('review')}
            onOpenFormulas={() => setSubScreen({ type: 'formulas', backTab: 'home' })}
            onSignOut={back}
            onRetry={() => {
              void online.refreshHistory();
            }}
          />
        ) : tab === 'review' ? (
          <ReviewScreen
            attempts={history}
            bookmarks={study.data.bookmarks}
            masteredIds={study.data.masteredIds}
            preset={reviewPreset}
            onToggleBookmark={study.toggleBookmark}
            onStartDrill={items => setSubScreen({ type: 'drill', items, backTab: 'review' })}
            onGoPractice={online.openPractice}
          />
        ) : tab === 'overview' ? (
          <OverviewScreen
            attempts={history}
            predictions={latestPredictions(history)}
            highConfWrongCount={mistakeSummary.highConfWrongCount}
            busy={busy}
            error={error}
            onRetry={() => {
              void online.refreshHistory();
            }}
            onInspectKnowledgePoint={kp => {
              setReviewPreset({ tab: 'all', kp, onlyHighConfWrong: false, nonce: Date.now() });
              setTab('review');
            }}
            onInspectHighConfWrong={() => {
              setReviewPreset({ tab: 'mistakes', kp: 'all', onlyHighConfWrong: true, nonce: Date.now() });
              setTab('review');
            }}
          />
        ) : (
          <ProfileScreen
            mode="online"
            accountName={online.account?.name ?? ''}
            serverUrl={serverUrl}
            attemptCount={history.length}
            bookmarkCount={study.data.bookmarks.length}
            masteredCount={mistakeSummary.masteredCount}
            preferences={study.data.preferences}
            onUpdatePreferences={study.updatePreferences}
            onClearLocalStudy={study.clearLocalStudy}
            onSignOutOrEntry={back}
          />
        )}
      </View>
      <BottomNav
        activeTab={tab}
        disabled={busy}
        onSelect={nextTab => {
          setTab(nextTab);
          if (nextTab === 'overview' || nextTab === 'review') {
            void online.refreshHistory();
          }
        }}
        pendingMistakesCount={mistakeSummary.pendingMistakes.length}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: palette.canvas,
    overflow: 'hidden',
  },
  screen: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  shell: {
    flex: 1,
  },
  tabBody: {
    flex: 1,
  },
});
