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
import Svg, { Ellipse, G } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isLoopbackHost } from '../config';
import { questions, sampleFollowups } from '../questions';
import { buildTrail, summarizeAttempts, type KnowledgePoint } from '../learning';
import type { Attempt, ItemRole } from '../practice';
import { PracticeTrail } from './PracticeTrail';
import {
  AnimatedReveal,
  BrandLockup,
  GlassButton,
  GlassCard,
  MarkedTitle,
  NavPill,
  NoticeBanner,
  TopBar,
} from './components';
import { ArrowIcon, ChevronIcon, FormulaIcon, OfflineIcon, ReviewIcon, ServerIcon, TopicIcon } from './Icons';
import {
  APP_NAME,
  APP_VERSION,
  knowledgeShortNames,
  palette,
  radius,
  space,
  tabularNums,
  touchMin,
  type,
} from './tokens';

export function StudyCat({ size }: { size: number }) {
  return (
    <View style={{ width: size, height: size }} aria-hidden pointerEvents="none">
      <Image source={require('../../assets/trail-cat.webp')} style={{ width: size, height: size }} resizeMode="contain" accessible={false} />
      {/* Pips share the artwork's coordinates. The two views show opposite corners: 1/2/3 and 6/4/5. */}
      <Svg style={StyleSheet.absoluteFill} width={size} height={size} viewBox="0 0 1254 1254">
        <G fill={palette.ink}>
          <Ellipse cx={205} cy={951} rx={22} ry={15} />
          <Ellipse cx={128} cy={1015} rx={13} ry={16} /><Ellipse cx={177} cy={1095} rx={13} ry={16} />
          {[0, 1, 2].map(i => <Ellipse key={i} cx={239 + 26 * i} cy={1095 - 43 * i} rx={11} ry={14} />)}
          {[[417, 1062], [433, 1054], [449, 1046], [445, 1079], [461, 1071], [477, 1063]].map(([x, y]) =>
            <Ellipse key={x} cx={x} cy={y} rx={8} ry={5.8} />)}
          {[[391, 1100], [430, 1120], [391, 1142], [430, 1162],
            [469, 1120], [505, 1100], [469, 1162], [505, 1142], [487, 1131]].map(([x, y]) =>
            <Ellipse key={x + '-' + y} cx={x} cy={y} rx={7.3} ry={9.5} />)}
        </G>
      </Svg>
    </View>
  );
}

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
  const artWidth = Math.min(width - 54, compact ? 178 : 305, height * (compact ? 0.23 : 0.39));

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.entry} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <TopBar left={<BrandLockup />} right={<ModeLabel online={isOnline} />} />
        <View style={[styles.welcome, compact && styles.compact]}>
          <StudyCat size={artWidth} />
          <View style={styles.titleBlock}>
            <View style={styles.headline}><MarkedTitle large>{isOnline ? `登录${APP_NAME}` : '概率基础练习'}</MarkedTitle></View>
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
    <View style={styles.mode}>
      {online ? <ServerIcon color={palette.ink} size={17} /> : <OfflineIcon color={palette.ink} size={17} />}
      <Text style={styles.modeText}>{online ? '在线模式' : '离线模式'}</Text>
    </View>
  );
}

export function HomeScreen({
  accountName, total, roundAttempts, next, practiceLabel, attempts, pendingMistakesCount = 0,
  highConfWrongCount = 0, busy = false, error = '', onStartPractice, onOpenReview,
  onOpenFormulas, onInspectTopic, onInspectHighConfWrong, onSignOut, onRetry,
}: {
  accountName: string;
  total?: number;
  roundAttempts: readonly Attempt[];
  next?: ItemRole | null;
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
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const short = height - insets.top - insets.bottom < 805;
  const artWidth = Math.min(short ? 143 : 195, (width - 40) * (fontScale > 1.15 ? 0.39 : 0.49));
  const steps = buildTrail(roundAttempts);
  const weakest = summary.weakestKnowledgePoint;
  const followups = steps.filter(step => step.followup).length;
  const hasSession = total !== undefined;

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

      <View>
        <View style={styles.course}>
          <View style={styles.courseCopy}>
            <MarkedTitle large={width >= 320 && fontScale <= 1.18}>概率基础</MarkedTitle>
            {hasSession || steps.length ? (
              <View>
                <Text style={type.label}>{hasSession ? '本轮主干' : '最近一轮主干'}</Text>
                <Text style={[styles.courseCount, tabularNums]}>
                  {steps.length}
                  <Text style={styles.total}>{hasSession ? ` / ${total}` : ' 题'}</Text>
                </Text>
              </View>
            ) : <Text style={type.subtitle}>4 个考点 · 在线练习</Text>}
          </View>
          <StudyCat size={artWidth} />
        </View>
        {hasSession || steps.length ? (
          <PracticeTrail steps={steps} total={total ?? steps.length} next={next} />
        ) : null}
        {followups > 0 || summary.currentStreak >= 2 ? (
          <View style={styles.caption}>
            <Text style={[type.caption, { color: palette.branch }]}>{followups ? `另答 ${followups} 道追问` : ''}</Text>
            {summary.currentStreak >= 2 && <Text style={type.label}>连对 {summary.currentStreak} 题</Text>}
          </View>
        ) : null}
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
          <ReviewIcon color={palette.ink} size={23} />
          <View style={styles.shrink}>
            <Text style={type.subtitle}>错题巩固</Text>
            {pendingMistakesCount > 0 && <Text style={type.caption}>{pendingMistakesCount} 题待攻克</Text>}
          </View>
        </Pressable>
        <View style={styles.separator} />
        <Pressable
          accessibilityRole="button" accessibilityLabel="公式速查" disabled={busy} onPress={() => onOpenFormulas()}
          style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}
        >
          <FormulaIcon color={palette.ink} size={24} />
          <Text style={[styles.shrink, type.subtitle]}>公式速查</Text>
        </Pressable>
      </View>

      <View style={styles.section}>
        <MarkedTitle>四大考点</MarkedTitle>
        <Text style={type.caption}>{summary.count ? '主干答对 / 已答' : '点按考点查公式'}</Text>
      </View>
      <View>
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
              <TopicIcon id={kp.id} size={35} />
              <View style={styles.topicBody}>
                <Text style={type.subtitle}>{name}</Text>
                {weakest?.id === kp.id && <Text style={styles.suggestion}>建议巩固</Text>}
              </View>
              <Text style={[type.label, tabularNums, { fontSize: 15 }]}>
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
  mode: { flexDirection: 'row', gap: 7, alignItems: 'center', paddingVertical: 6 },
  modeText: { ...type.label, fontWeight: '700', color: palette.ink },
  welcome: { flexGrow: 1, alignItems: 'center', justifyContent: 'space-evenly', gap: 24, paddingVertical: 16 },
  compact: { gap: 14, paddingVertical: 0 },
  titleBlock: { alignItems: 'center', gap: 18 },
  headline: { alignSelf: 'center' },
  subtitle: { ...type.label, textAlign: 'center', fontSize: 14, lineHeight: 22, color: palette.inkSecondary },
  serverCard: { borderRadius: radius.md, borderColor: palette.borderSubtle },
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
  home: { flexGrow: 1, padding: space.xl, paddingTop: 12, gap: 12 },
  shortHome: { gap: 7, paddingVertical: 8 },
  account: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  course: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  courseCopy: { gap: 14, alignItems: 'flex-start', flex: 1 },
  courseCount: { ...type.display, fontSize: 45, lineHeight: 54, color: palette.primary, fontWeight: '900' },
  total: { fontSize: 29, fontWeight: '800' },
  caption: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 5 },
  shortcut: {
    flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', minHeight: 52,
    borderRadius: radius.sm, paddingHorizontal: 4, gap: 8,
  },
  separator: { height: 26, width: 1, backgroundColor: palette.border },
  section: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 5, marginTop: 4 },
  topic: {
    flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 62, paddingHorizontal: 5, paddingVertical: 8,
    borderColor: palette.borderSubtle, borderBottomWidth: 1,
  },
  shortTopic: { minHeight: 54, paddingVertical: 5 },
  topicBody: { flex: 1, gap: 2 },
  suggestion: { ...type.caption, color: palette.warning, flexShrink: 1 },
  notice: { flexDirection: 'row', gap: 10, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: palette.warningContainer, alignItems: 'center', justifyContent: 'center', minHeight: touchMin, borderRadius: radius.sm },
  pressed: { backgroundColor: palette.primaryContainer },
});
