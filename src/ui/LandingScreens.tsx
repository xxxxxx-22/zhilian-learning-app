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
  type ImageStyle,
} from 'react-native';
import { summarizeAttempts } from '../learning';
import { isLoopbackHost } from '../config';
import type { Attempt } from '../practice';
import { BrandLockup, GlassButton, GlassCard, NavPill, NoticeBanner, StatusChip, TopBar, AnimatedReveal } from './components';
import { FormulaIcon, ReviewIcon } from './Icons';
import {
  formatAccuracy,
  knowledgeShortNames,
  palette,
  radius,
  space,
  tabularNums,
  touchMin,
  type,
} from './tokens';

const probabilityArt = require('../../assets/probability-glass.jpg');
const knowledgeIds = Object.keys(knowledgeShortNames) as Attempt['knowledge_point'][];

export type ServerConfig = {
  serverUrl: string;
  defaultServerUrl: string;
  onTest: (url: string) => Promise<string>;
  onSave: (url: string) => Promise<void>;
  onReset?: () => Promise<void>;
  onSwitchOffline?: () => void;
};

function ServerConfigPanel({ mode, config }: { mode: 'offline' | 'online'; config: ServerConfig }) {
  const isOnline = mode === 'online';
  const [expanded, setExpanded] = useState(false);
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
    <GlassCard variant="tonal" style={styles.serverCard}>
      <View style={styles.serverHeader}>
        <View style={styles.serverCopy}>
          <Text style={styles.serverLabel}>{isOnline ? '当前服务' : '在线练习'}</Text>
          <Text numberOfLines={1} style={styles.serverValue}>
            {isOnline ? config.serverUrl : '当前使用离线样题，可连接练习服务器'}
          </Text>
        </View>
        <NavPill
          label={expanded ? '收起' : isOnline ? '修改服务地址' : '连接在线服务'}
          onPress={() => setExpanded(current => !current)}
        />
      </View>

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
              onChangeText={setDraft}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              style={styles.textInput}
            />
          </View>

          {showLoopbackHint ? (
            <NoticeBanner
              tone="warning"
              message="安卓真机请填写电脑的局域网 IP（如 http://192.168.x.x:8000），模拟器请用 http://10.0.2.2:8000。"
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
              label={isOnline ? '保存地址' : '保存并进入登录'}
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

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.column}>
          <TopBar
            left={<BrandLockup />}
            right={<StatusChip label={isOnline ? '在线练习' : '离线预览'} tone={isOnline ? 'primary' : 'neutral'} />}
            title={isOnline ? '进入知练' : '本地测试账号'}
            subtitle="概率基础 · 自适应单选练习"
          />

          <GlassCard variant="glass" style={styles.heroCard}>
            <View style={styles.coverFrame}>
              <Image
                source={probabilityArt}
                style={styles.coverImage}
                resizeMode="cover"
                accessible={false}
              />
            </View>

            <View style={styles.heroBody}>
              <Text accessibilityRole="header" style={type.headline}>
                {isOnline ? '使用练习码登录' : '测试学员'}
              </Text>
              <Text style={styles.helperText}>
                {isOnline
                  ? '输入分配的个人练习码即可开始或继续练习，系统会同步作答进度与学习统计。'
                  : '当前为本地样题预览模式，包含 12 道概率基础样题，可用于离线体验答题与学习概览。'}
              </Text>

              {isOnline ? (
                <View style={styles.formGroup}>
                  <Text style={styles.inputLabel}>练习码</Text>
                  <View
                    style={[
                      styles.inputShell,
                      focused && styles.inputShellFocused,
                      Boolean(error) && styles.inputShellError,
                    ]}
                  >
                    <TextInput
                      accessibilityLabel="练习码"
                      placeholder="输入分配的练习码"
                      placeholderTextColor={palette.inkMuted}
                      autoCapitalize="none"
                      autoCorrect={false}
                      secureTextEntry={!showCode}
                      editable={!busy}
                      returnKeyType="go"
                      value={code}
                      onChangeText={onChangeCode}
                      onFocus={() => setFocused(true)}
                      onBlur={() => setFocused(false)}
                      onSubmitEditing={() => {
                        if (canSubmit) onSubmit();
                      }}
                      style={styles.textInput}
                    />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={showCode ? '隐藏练习码' : '显示练习码'}
                      onPress={() => setShowCode(current => !current)}
                      android_ripple={{ color: palette.rippleTonal }}
                      style={({ pressed }) => [styles.inputToggle, pressed && styles.pressed]}
                    >
                      <Text style={styles.inputToggleText}>{showCode ? '隐藏' : '显示'}</Text>
                    </Pressable>
                  </View>

                  <NoticeBanner message={error} tone="error" />

                  <GlassButton
                    label={restoring ? '正在恢复登录状态…' : busy ? '正在登录…' : '登录'}
                    disabled={!canSubmit}
                    onPress={onSubmit}
                  />
                </View>
              ) : (
                <GlassButton label="使用测试账号进入" onPress={onSubmit} />
              )}
            </View>
          </GlassCard>

          {serverConfig ? <ServerConfigPanel mode={mode} config={serverConfig} /> : null}

          <Text style={styles.footnote}>
            {isOnline
              ? '无需填写姓名或学号，仅记录本题作答与答题行为用于个性化练习。'
              : '提示：未配置在线服务地址时自动运行离线样题。'}
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function HomeScreen({
  accountName,
  questionCountLabel,
  practiceLabel,
  attempts,
  pendingMistakesCount = 0,
  busy = false,
  error = '',
  onStartPractice,
  onOpenReview,
  onOpenFormulas,
  onSignOut,
  onRetry,
}: {
  accountName: string;
  questionCountLabel: string;
  practiceLabel: string;
  attempts: readonly Attempt[];
  pendingMistakesCount?: number;
  busy?: boolean;
  error?: string;
  onStartPractice: () => void;
  onOpenReview?: () => void;
  onOpenFormulas?: () => void;
  onSignOut?: () => void;
  onRetry?: () => void;
}) {
  const summary = summarizeAttempts(attempts);

  return (
    <ScrollView contentContainerStyle={styles.scrollContent}>
      <View style={styles.column}>
        <TopBar
          left={<BrandLockup />}
          right={(
            <View style={styles.accountRow}>
              <View style={styles.accountPill}>
                <Text numberOfLines={1} style={styles.accountText}>
                  {accountName}
                </Text>
              </View>
              {onSignOut ? (
                <NavPill label="退出账号" onPress={onSignOut} disabled={busy} />
              ) : null}
            </View>
          )}
          title="选择练习主题"
        />

        <GlassCard variant="glass" style={styles.heroCard}>
          <View style={styles.coverFrameCompact}>
            <Image
              source={probabilityArt}
              style={styles.coverImage}
              resizeMode="cover"
              accessible={false}
            />
            <View style={styles.coverOverlayTag}>
              <Text style={styles.coverOverlayText}>{questionCountLabel}</Text>
            </View>
          </View>

          <View style={styles.heroBody}>
            <View style={styles.topicHeader}>
              <View style={styles.topicTitleRow}>
                <Text accessibilityRole="header" style={type.headline}>
                  概率基础
                </Text>
                {summary.currentStreak >= 2 ? (
                  <StatusChip label={`连对 ${summary.currentStreak} 题`} tone="success" />
                ) : null}
              </View>
              <Text style={styles.helperText}>
                围绕古典概型、条件概率、独立性与方差性质进行针对性单选训练。
              </Text>
            </View>

            <View style={styles.chipRow}>
              {knowledgeIds.map(id => (
                <StatusChip key={id} label={knowledgeShortNames[id]} tone="neutral" />
              ))}
            </View>

            {summary.count > 0 ? (
              <View style={styles.inlineStats}>
                <View style={styles.inlineStatCell}>
                  <Text style={type.caption}>累计已答</Text>
                  <Text style={[styles.inlineStatValue, tabularNums]}>{summary.count} 题</Text>
                </View>
                <View style={styles.inlineStatDivider} />
                <View style={styles.inlineStatCell}>
                  <Text style={type.caption}>历史正确率</Text>
                  <Text style={[styles.inlineStatValue, tabularNums]}>
                    {formatAccuracy(summary.accuracy)}
                  </Text>
                </View>
                <View style={styles.inlineStatDivider} />
                <View style={styles.inlineStatCell}>
                  <Text style={type.caption}>平均耗时</Text>
                  <Text style={[styles.inlineStatValue, tabularNums]}>
                    {summary.averageTimeMs === null
                      ? '—'
                      : `${(summary.averageTimeMs / 1000).toFixed(1)} 秒`}
                  </Text>
                </View>
              </View>
            ) : null}

            {summary.weakestKnowledgePoint ? (
              <View style={styles.weakBar}>
                <StatusChip label="薄弱提示" tone="warning" />
                <Text style={styles.weakText}>
                  {knowledgeShortNames[summary.weakestKnowledgePoint.id]} 正确率{' '}
                  {formatAccuracy(summary.weakestKnowledgePoint.accuracy)}
                </Text>
              </View>
            ) : null}

            <NoticeBanner message={error} tone="error" />
            {error && onRetry ? (
              <GlassButton label="重新连接" variant="tonal" disabled={busy} onPress={onRetry} />
            ) : null}

            <GlassButton
              label={busy ? '正在加载…' : practiceLabel}
              disabled={busy}
              onPress={onStartPractice}
            />
          </View>
        </GlassCard>

        <View style={styles.quickRow}>
          <GlassCard variant="elevated" style={styles.quickCard}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="错题巩固"
              disabled={busy || !onOpenReview}
              onPress={onOpenReview}
              android_ripple={{ color: palette.rippleTonal }}
              style={({ pressed }) => [styles.quickPress, pressed && !busy && styles.pressed]}
            >
              <View style={styles.quickIconBox}>
                <ReviewIcon color={palette.primary} size={20} />
              </View>
              <Text style={type.subtitle}>错题巩固</Text>
              <Text style={type.caption}>
                {pendingMistakesCount > 0 ? `待攻克 ${pendingMistakesCount} 题` : '暂无待攻克错题'}
              </Text>
            </Pressable>
          </GlassCard>

          <GlassCard variant="elevated" style={styles.quickCard}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="公式速查"
              disabled={busy || !onOpenFormulas}
              onPress={onOpenFormulas}
              android_ripple={{ color: palette.rippleTonal }}
              style={({ pressed }) => [styles.quickPress, pressed && !busy && styles.pressed]}
            >
              <View style={styles.quickIconBox}>
                <FormulaIcon color={palette.primary} size={20} />
              </View>
              <Text style={type.subtitle}>公式速查</Text>
              <Text style={type.caption}>4 大考点速记</Text>
            </Pressable>
          </GlassCard>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    paddingBottom: space.xxl,
  },
  column: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    gap: space.lg,
  },
  heroCard: {
    padding: space.sm,
    gap: 0,
  },
  coverFrame: {
    width: '100%',
    aspectRatio: 1.65,
    maxHeight: 245,
    borderRadius: radius.lg,
    backgroundColor: '#CEEDE7',
    overflow: 'hidden',
  },
  coverFrameCompact: {
    width: '100%',
    aspectRatio: 1.85,
    maxHeight: 210,
    borderRadius: radius.lg,
    backgroundColor: '#CEEDE7',
    overflow: 'hidden',
  },
  coverImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  } satisfies ImageStyle,
  coverOverlayTag: {
    position: 'absolute',
    left: space.md,
    bottom: space.md,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: '#FFFFFFEB',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  coverOverlayText: {
    color: palette.ink,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
  },
  heroBody: {
    paddingHorizontal: space.md,
    paddingTop: space.lg,
    paddingBottom: space.md,
    gap: space.md,
  },
  topicHeader: {
    gap: space.xs,
  },
  helperText: {
    color: palette.inkSecondary,
    fontSize: 14,
    lineHeight: 22,
  },
  formGroup: {
    gap: space.sm,
  },
  inputLabel: {
    color: palette.ink,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  inputShell: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: palette.border,
    backgroundColor: palette.surfaceElevated,
    paddingLeft: 14,
    paddingRight: 6,
  },
  inputShellFocused: {
    borderColor: palette.primary,
  },
  inputShellError: {
    borderColor: palette.error,
  },
  textInput: {
    flex: 1,
    minHeight: touchMin,
    color: palette.ink,
    fontSize: 16,
    paddingVertical: 10,
  },
  inputToggle: {
    minWidth: touchMin,
    minHeight: touchMin,
    paddingHorizontal: space.md,
    borderRadius: radius.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inputToggleText: {
    color: palette.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  footnote: {
    color: palette.inkMuted,
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
    paddingHorizontal: space.sm,
  },
  serverCard: {
    padding: space.md,
    gap: space.md,
  },
  serverHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  serverCopy: {
    flexShrink: 1,
    flexGrow: 1,
    gap: 2,
    minWidth: 140,
  },
  serverLabel: {
    color: palette.inkSecondary,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '700',
  },
  serverValue: {
    color: palette.ink,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  serverBody: {
    gap: space.sm,
  },
  serverActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
    paddingTop: space.xs,
  },

  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  accountPill: {
    minHeight: 36,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: '#F5FFFC',
    borderWidth: 1,
    borderColor: palette.glassRim,
    justifyContent: 'center',
    maxWidth: 150,
  },
  accountText: {
    color: palette.primary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  inlineStats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    borderRadius: radius.md,
    backgroundColor: palette.surfaceTonal,
    borderWidth: 1,
    borderColor: palette.borderSubtle,
  },
  inlineStatCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  inlineStatDivider: {
    width: 1,
    height: 28,
    backgroundColor: palette.border,
  },
  inlineStatValue: {
    color: palette.ink,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '800',
  },

  topicTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  weakBar: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    backgroundColor: palette.warningContainer,
    borderWidth: 1,
    borderColor: palette.warningBorder,
  },
  weakText: {
    color: palette.ink,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
  },
  quickRow: {
    flexDirection: 'row',
    gap: space.md,
  },
  quickCard: {
    flex: 1,
    padding: 0,
    overflow: 'hidden',
  },
  quickPress: {
    minHeight: 88,
    padding: space.md,
    gap: 4,
    justifyContent: 'center',
  },
  quickIconBox: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: palette.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  pressed: {
    opacity: 0.85,
  },
});
