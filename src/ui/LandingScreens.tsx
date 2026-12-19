import { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { isLoopbackHost } from '../config';
import { questions, sampleFollowups } from '../questions';
import { summarizeAttempts, type KnowledgePoint } from '../learning';
import type { Attempt } from '../practice';
import {
  AnimatedReveal,
  BrandLockup,
  GlassButton,
  GlassCard,
  GlassProgressBar,
  NavPill,
  NoticeBanner,
  StatusChip,
  TopBar,
} from './components';
import { ArrowIcon, ChevronIcon, FormulaIcon, OfflineIcon, ReviewIcon, ServerIcon, TopicIcon } from './Icons';
import {
  APP_VERSION,
  formatAccuracy,
  knowledgeShortNames,
  palette,
  radius,
  space,
  tabularNums,
  touchMin,
  type,
} from './tokens';

const probabilityArt = require('../../assets/study-cat.jpg');

export type ServerConfig = {
  serverUrl: string;
  defaultServerUrl: string;
  onTest: (url: string) => Promise<string>;
  onSave: (url: string) => Promise<void>;
  onReset?: () => Promise<void>;
  onSwitchOffline?: () => void;
};

function ServerConfigPanel({ mode, config, expanded, onToggle }: {
  mode: 'offline' | 'online';
  config: ServerConfig;
  expanded: boolean;
  onToggle: () => void;
}) {
  const isOnline = mode === 'online';
  const [draft, setDraft] = useState(config.serverUrl);
  const [focused, setFocused] = useState(false);
  const [working, setWorking] = useState(false);
  const [result, setResult] = useState<{ tone: 'info' | 'error'; message: string } | null>(null);

  async function attempt(action: () => Promise<string | void>, success?: string) {
    if (working) return;
    setWorking(true);
    setResult(null);
    try {
      const message = await action();
      if (message || success) setResult({ tone: 'info', message: message || success || '' });
    } catch (failure) {
      setResult({ tone: 'error', message: failure instanceof Error ? failure.message : '操作失败，请重试。' });
    } finally {
      setWorking(false);
    }
  }

  const showLoopbackHint = Platform.OS === 'android' && isLoopbackHost(draft);
  const canReset = Boolean(config.onReset && config.defaultServerUrl && config.serverUrl !== config.defaultServerUrl);

  return (
    <GlassCard style={styles.serverCard}>
      <Pressable
        accessibilityRole="button"
        aria-expanded={expanded}
        onPress={onToggle}
        style={styles.serverHeader}
      >
        <ServerIcon color={palette.ink} size={25} />
        <View style={styles.flex}>
          <Text style={type.subtitle}>{isOnline ? '当前服务' : '连接在线服务'}</Text>
          {isOnline && <Text numberOfLines={1} style={type.caption}>{config.serverUrl}</Text>}
        </View>
        <ChevronIcon color={palette.ink} size={18} direction={expanded ? 'up' : 'right'} />
      </Pressable>

      {expanded ? (
        <AnimatedReveal style={styles.serverBody}>
          <Text style={styles.inputLabel}>服务地址</Text>
          <View style={[styles.inputShell, focused && styles.inputShellFocused]}>
            <TextInput
              accessibilityLabel="服务地址"
              placeholder="例如 http://192.168.1.10:8000"
              placeholderTextColor={palette.inkMuted}
              keyboardType="url"
              autoCapitalize="none"
              autoCorrect={false}
              value={draft}
              editable={!working}
              onChangeText={value => { setDraft(value); setResult(null); }}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              style={styles.textInput}
            />
          </View>

          {showLoopbackHint ? (
            <NoticeBanner
              tone="warning"
              message="安卓真机请填写服务器公网 IP 或局域网 IP（如 http://192.168.x.x:8000），模拟器请用 http://10.0.2.2:8000。"
            />
          ) : null}
          {result ? <NoticeBanner tone={result.tone} message={result.message} /> : null}

          <View style={styles.serverActions}>
            <GlassButton
              compact
              variant="tonal"
              label={working ? '处理中…' : '测试连接'}
              disabled={working || !draft.trim()}
              onPress={() => { void attempt(() => config.onTest(draft)); }}
            />
            <GlassButton
              compact
              label={isOnline ? '保存地址' : '使用此服务'}
              disabled={working || !draft.trim()}
              onPress={() => {
                void attempt(async () => {
                  await config.onSave(draft);
                  if (isOnline) return '服务地址已保存。';
                });
              }}
            />
            {canReset ? (
              <GlassButton
                compact
                variant="ghost"
                label="恢复默认"
                disabled={working}
                onPress={() => {
                  void attempt(async () => {
                    await config.onReset?.();
                    setDraft(config.defaultServerUrl);
                    return '已恢复默认服务地址。';
                  });
                }}
              />
            ) : null}
            {isOnline && config.onSwitchOffline ? (
              <GlassButton
                compact
                variant="ghost"
                label="切换离线预览"
                disabled={working}
                onPress={config.onSwitchOffline}
              />
            ) : null}
          </View>
        </AnimatedReveal>
      ) : null}
    </GlassCard>
  );
}

export function EntryScreen({
  mode,
  code,
  onChangeCode,
  onSubmit,
  busy = false,
  error = '',
  restoring = false,
  serverConfig,
}: {
  mode: 'offline' | 'online';
  code?: string;
  onChangeCode?: (value: string) => void;
  onSubmit: () => void;
  busy?: boolean;
  error?: string;
  restoring?: boolean;
  serverConfig?: ServerConfig;
}) {
  const [focused, setFocused] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const isOnline = mode === 'online';
  const canSubmit = isOnline ? Boolean(code?.trim()) && !busy && !restoring : !busy;

  const [expanded, setExpanded] = useState(false);
  const { height, width } = useWindowDimensions();
  const compact = isOnline || expanded;
  const artWidth = Math.min(width - 40, compact ? 230 : 410, height * (compact ? 0.32 : 0.49));

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.entry} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <TopBar left={<BrandLockup />} right={<ModeLabel online={isOnline} />} />
        <View style={[styles.welcome, compact && styles.compact]}>
          <Image source={probabilityArt} style={{ width: artWidth, height: artWidth * 2 / 3 }} resizeMode="contain" accessible={false} />
          <View style={styles.titleBlock}>
            <View style={styles.headline}>
              <View aria-hidden style={styles.highlight} />
              <Text accessibilityRole="header" style={[styles.title, compact && type.display]}>
                {isOnline ? '登录知练' : '概率基础练习'}
              </Text>
            </View>
            <Text style={styles.subtitle}>
              {isOnline ? '输入个人练习码，继续你的概率练习' :
                `4 个考点   ·   ${questions.length} 道主干题   ·   ${sampleFollowups.length} 道备选追问`}
            </Text>
          </View>
        </View>
        {isOnline && (
          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>练习码</Text>
            <View style={[styles.inputShell, focused && styles.inputShellFocused, Boolean(error) && styles.inputShellError]}>
              <TextInput
                accessibilityLabel="练习码"
                placeholder="输入分配的练习码"
                placeholderTextColor={palette.inkMuted}
                autoCapitalize="none"
                autoCorrect={false}
                secureTextEntry={!showCode}
                editable={!busy && !restoring}
                returnKeyType="go"
                value={code}
                onChangeText={onChangeCode}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onSubmitEditing={() => { if (canSubmit) onSubmit(); }}
                style={styles.textInput}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={showCode ? '隐藏练习码' : '显示练习码'}
                onPress={() => setShowCode(current => !current)}
                style={styles.inputToggle}
              >
                <Text style={styles.link}>{showCode ? '隐藏' : '显示'}</Text>
              </Pressable>
            </View>
            <NoticeBanner message={error} />
          </View>
        )}
        <GlassButton
          label={!isOnline ? '开始离线体验' : restoring ? '正在恢复登录…' : busy ? '正在登录…' : '登录并练习'}
          disabled={!canSubmit}
          onPress={onSubmit}
          icon={canSubmit ? <ArrowIcon color={palette.onPrimary} size={23} /> : undefined}
        />
        {serverConfig && (
          <ServerConfigPanel config={serverConfig} mode={mode} expanded={expanded} onToggle={() => setExpanded(value => !value)} />
        )}
        <Text style={styles.footnote}>
          {isOnline ? '无需姓名或学号，作答与把握度用于练习分析' : `本机体验   ·   v${APP_VERSION}`}
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function ModeLabel({ online }: { online: boolean }) {
  return (
    <View style={[styles.mode, online && styles.online]}>
      {online ? <ServerIcon color={palette.ink} size={17} /> : <OfflineIcon color={palette.ink} size={17} />}
      <Text style={styles.modeText}>{online ? '在线模式' : '离线模式'}</Text>
    </View>
  );
}

export function HomeScreen({
  accountName, questionCountLabel, practiceLabel, attempts, pendingMistakesCount = 0,
  highConfWrongCount = 0, busy = false, error = '', onStartPractice, onOpenReview,
  onOpenFormulas, onInspectTopic, onInspectHighConfWrong, onSignOut, onRetry,
}: {
  accountName: string;
  questionCountLabel: string;
  practiceLabel: string;
  attempts: readonly Attempt[];
  pendingMistakesCount?: number;
  highConfWrongCount?: number;
  busy?: boolean;
  error?: string;
  onStartPractice: () => void;
  onOpenReview: () => void;
  onOpenFormulas: (topic?: KnowledgePoint) => void;
  onInspectTopic: (topic: KnowledgePoint) => void;
  onInspectHighConfWrong: () => void;
  onSignOut?: () => void;
  onRetry?: () => void;
}) {
  const summary = summarizeAttempts(attempts);
  const { width, height } = useWindowDimensions();
  const small = width < 365;
  const short = height < 790;
  const artWidth = Math.min(short ? 148 : 210, (width - 40) * 0.52);
  const weakest = summary.weakestKnowledgePoint;
  const stats = [
    ['累计已答', String(summary.count)],
    ['主干正确率', formatAccuracy(summary.baseAccuracy)],
    ['平均耗时', `${((summary.averageTimeMs ?? 0) / 1000).toFixed(1)} 秒`],
  ];

  return (
    <ScrollView contentContainerStyle={[styles.home, short && styles.shortHome]} showsVerticalScrollIndicator={false}>
      <TopBar
        left={<BrandLockup />}
        right={onSignOut ? (
          <View style={styles.account}>
            <Text numberOfLines={1} style={[type.label, styles.shrink]}>{accountName}</Text>
            <NavPill label="退出" onPress={onSignOut} disabled={busy} accessibilityLabel="退出账号" />
          </View>
        ) : <ModeLabel online={false} />}
      />

      <View style={styles.course}>
        <View style={styles.courseCopy}>
          <View style={styles.row}>
            <View style={styles.mark} />
            <Text accessibilityRole="header" style={small ? type.headline : type.display}>概率基础</Text>
          </View>
          <Text style={styles.courseCount}>{questionCountLabel}</Text>
          {summary.currentStreak >= 2 && <StatusChip label={`连对 ${summary.currentStreak} 题`} tone="success" />}
        </View>
        <Image source={probabilityArt} resizeMode="contain" style={{ width: artWidth, height: artWidth * 2 / 3 }} accessible={false} />
      </View>

      <NoticeBanner message={error} />
      {error && onRetry && <GlassButton label="重新连接" variant="tonal" disabled={busy} onPress={onRetry} />}
      <GlassButton
        label={busy ? '正在加载…' : practiceLabel}
        disabled={busy}
        onPress={onStartPractice}
        icon={!busy && <ArrowIcon color={palette.onPrimary} size={23} />}
      />
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button" accessibilityLabel="错题巩固" disabled={busy} onPress={onOpenReview}
          style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}
        >
          <ReviewIcon color={palette.ink} size={small ? 26 : 34} filled />
          <View style={styles.shrink}>
            <Text style={type.subtitle}>错题巩固</Text>
            {pendingMistakesCount > 0 && <Text style={type.caption}>{pendingMistakesCount} 题待攻克</Text>}
          </View>
          {!small && <ChevronIcon color={palette.ink} direction="right" />}
        </Pressable>
        <Pressable
          accessibilityRole="button" accessibilityLabel="公式速查" disabled={busy} onPress={() => onOpenFormulas()}
          style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}
        >
          <FormulaIcon color={palette.ink} size={small ? 26 : 34} />
          <Text style={[styles.shrink, type.subtitle]}>公式速查</Text>
          {!small && <ChevronIcon color={palette.ink} direction="right" />}
        </Pressable>
      </View>

      {summary.count > 0 && (
        <View style={styles.stats}>
          {stats.map(([label, value]) => (
            <View key={label} style={styles.stat}>
              <Text style={[type.subtitle, tabularNums]}>{value}</Text>
              <Text style={type.caption}>{label}</Text>
            </View>
          ))}
        </View>
      )}
      <View style={styles.section}>
        <View style={styles.row}>
          <View style={styles.smallMark} />
          <Text accessibilityRole="header" style={type.title}>四大考点</Text>
        </View>
        <Text style={type.caption}>{summary.count ? '主干答对 / 已答' : '点按考点查公式'}</Text>
      </View>
      <View style={[styles.topics, short && styles.tight]}>
        {summary.knowledgePoints.map(kp => {
          const name = knowledgeShortNames[kp.id];
          return (
            <Pressable
              key={kp.id}
              accessibilityRole="button"
              accessibilityLabel={kp.count ? `${name}，主干答对 ${kp.baseCorrectCount} / ${kp.baseCount}，查看作答记录` : `${name}，查看公式`}
              disabled={busy}
              onPress={() => kp.count ? onInspectTopic(kp.id) : onOpenFormulas(kp.id)}
              style={({ pressed }) => [styles.topic, short && styles.shortTopic, pressed && styles.pressed]}
            >
              <TopicIcon id={kp.id} size={38} />
              <View style={styles.topicBody}>
                <View style={styles.topicLabel}>
                  <Text style={type.subtitle}>{name}</Text>
                  {weakest?.id === kp.id && <Text style={styles.suggestion}>建议巩固</Text>}
                </View>
                <GlassProgressBar completed={kp.baseCorrectCount} total={kp.baseCount || 1} label={`${name}主干正确率`} />
              </View>
              <Text style={[type.label, tabularNums]}>
                {kp.baseCount ? `${kp.baseCorrectCount} / ${kp.baseCount}` : summary.count ? '查公式' : '未练习'}
              </Text>
              <ChevronIcon color={palette.ink} direction="right" />
            </Pressable>
          );
        })}
      </View>
      {highConfWrongCount > 0 && (
        <Pressable accessibilityRole="button" onPress={onInspectHighConfWrong} disabled={busy} style={styles.notice}>
          <Text style={styles.suggestion}>有 {highConfWrongCount} 道很有把握却答错的题，值得复查</Text>
          <ChevronIcon color={palette.warning} direction="right" />
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  entry: { flexGrow: 1, padding: space.xl, paddingTop: 16, gap: 16, width: '100%', maxWidth: 490, alignSelf: 'center' },
  mode: { flexDirection: 'row', gap: 7, alignItems: 'center', paddingHorizontal: 11, paddingVertical: 6, borderRadius: 9, backgroundColor: '#FFEC9A' },
  online: { backgroundColor: palette.primaryContainer },
  modeText: { ...type.label, fontWeight: '700', color: palette.ink },
  welcome: { flexGrow: 1, alignItems: 'center', justifyContent: 'space-evenly', gap: 24, paddingVertical: 16 },
  compact: { gap: 14, paddingVertical: 0 },
  titleBlock: { alignItems: 'center', gap: 18 },
  headline: { alignSelf: 'center' },
  highlight: {
    position: 'absolute', left: -3, bottom: 1, width: '35%', height: 12, borderRadius: 7,
    backgroundColor: palette.accent, transform: [{ rotate: '-3deg' }],
  },
  title: { ...type.display, fontSize: 38, lineHeight: 52, fontWeight: '900', letterSpacing: 1, textAlign: 'center' },
  subtitle: { ...type.label, textAlign: 'center', fontSize: 14, lineHeight: 22, color: palette.inkSecondary },
  serverCard: { borderRadius: radius.sm, borderColor: palette.inkSecondary, backgroundColor: 'transparent' },
  serverHeader: { flexDirection: 'row', minHeight: 58, paddingHorizontal: 18, gap: 14, alignItems: 'center' },
  serverBody: { gap: 10, padding: 14, paddingTop: 6 },
  formGroup: { gap: 8 },
  inputLabel: { ...type.label, fontSize: 14 },
  inputShell: {
    flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: radius.sm,
    backgroundColor: palette.surfaceOption, borderColor: palette.border,
  },
  inputShellFocused: { borderColor: palette.focus },
  inputShellError: { borderColor: palette.error },
  inputToggle: { minHeight: touchMin, justifyContent: 'center', paddingHorizontal: 14 },
  link: { ...type.label, color: palette.primary },
  textInput: { ...type.body, minHeight: 50, flex: 1, paddingHorizontal: 12, paddingVertical: 10, outlineWidth: 0 },
  serverActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  footnote: { ...type.caption, textAlign: 'center', paddingTop: 4 },
  home: { flexGrow: 1, padding: space.xl, paddingTop: 12, gap: 14 },
  shortHome: { gap: 9, paddingVertical: 8 },
  tight: { gap: 7 },
  shortTopic: { minHeight: 56, paddingVertical: 6 },
  topicLabel: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 5 },
  account: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  course: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  courseCopy: { gap: 8, alignItems: 'flex-start', flex: 1 },
  courseCount: { ...type.label, fontSize: 15, paddingLeft: 16 },
  mark: { width: 6, height: 31, backgroundColor: palette.accent, borderRadius: 3 },
  shortcut: {
    flex: 1, flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'center', minHeight: 68,
    borderWidth: 1, borderColor: palette.inkSecondary, borderRadius: radius.sm, paddingHorizontal: 6, gap: 4,
  },
  stats: { flexDirection: 'row', paddingVertical: 10, borderRadius: radius.sm, backgroundColor: palette.primaryContainer },
  stat: { flex: 1, alignItems: 'center', gap: 3 },
  section: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  smallMark: { width: 6, height: 21, backgroundColor: palette.accent, borderRadius: 3 },
  topics: { gap: 10 },
  topic: {
    flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 66, paddingHorizontal: 12, paddingVertical: 10,
    borderColor: '#9198AB', borderRadius: radius.sm, borderWidth: 1, backgroundColor: palette.surfaceOption,
  },
  topicBody: { gap: 7, flex: 1 },
  suggestion: { ...type.caption, color: palette.warning, flexShrink: 1 },
  notice: { flexDirection: 'row', gap: 10, backgroundColor: palette.warningContainer, alignItems: 'center', justifyContent: 'center', minHeight: touchMin, borderRadius: radius.sm },
  pressed: { backgroundColor: palette.primaryContainer },
});
