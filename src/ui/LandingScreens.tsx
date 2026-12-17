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
import { isLoopbackHost } from '../config';
import { summarizeAttempts } from '../learning';
import type { Attempt } from '../practice';
import {
  AnimatedReveal,
  BrandLockup,
  GlassButton,
  GlassCard,
  LiquidHeading,
  NavPill,
  NoticeBanner,
  StatusChip,
  TopBar,
} from './components';
import { ChevronIcon, FormulaIcon, ReviewIcon } from './Icons';
import {
  APP_VERSION,
  floatingNavClearance,
  formatAccuracy,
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

const probabilityArt = require('../../assets/probability-glass.jpg');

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
    <GlassCard variant="glass" style={styles.serverCard}>
      <Pressable
        accessibilityRole="button"
        aria-expanded={expanded}
        onPress={() => setExpanded(current => !current)}
        style={styles.serverHeader}
      >
        <View style={styles.serverCopy}>
          <Text style={styles.serverLabel}>{isOnline ? '当前服务' : '在线服务'}</Text>
          <Text numberOfLines={1} style={styles.serverValue}>
            {isOnline ? config.serverUrl : '离线样题模式 · 点击连接服务器'}
          </Text>
        </View>
        <View style={styles.serverToggle}>
          <Text style={styles.serverToggleText}>{expanded ? '收起' : isOnline ? '修改' : '连接'}</Text>
          <ChevronIcon color={palette.primary} size={14} direction={expanded ? 'up' : 'down'} />
        </View>
      </Pressable>

      {expanded ? (
        <AnimatedReveal style={styles.serverBody}>
          <Text style={styles.inputLabel}>服务地址</Text>
          <View style={[styles.inputShell, focused && styles.inputShellFocused]}>
            <TextInput
              accessibilityLabel="服务地址"
              placeholder="例如 http://47.123.3.22:8000"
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
              label={isOnline ? '保存地址' : '保存并登录'}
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
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        contentContainerStyle={styles.entryScrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.column}>
          <TopBar
            left={<BrandLockup />}
            right={<StatusChip label={isOnline ? '在线练习' : '离线预览'} tone={isOnline ? 'primary' : 'neutral'} />}
          />

          <GlassCard variant="glass" style={styles.heroCard}>
            <View style={styles.coverFrame}>
              <Image source={probabilityArt} style={styles.coverImage} resizeMode="cover" accessible={false} />
              <View aria-hidden style={styles.coverFade} />
            </View>

            <View style={styles.heroBody}>
              <View style={styles.heroHeadingGroup}>
                <LiquidHeading text={isOnline ? '进入知练' : '离线体验'} />
                <Text style={styles.helperText}>
                  {isOnline
                    ? '概率基础自适应练习 · 输入个人练习码开始或继续。'
                    : '含 12 道样题与 8 道变式/探针题，可在本地完整体验三档信心反馈。'}
                </Text>
              </View>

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
                    label={restoring ? '正在恢复登录…' : busy ? '正在登录…' : '登录进入'}
                    disabled={!canSubmit}
                    onPress={onSubmit}
                    icon={!restoring && !busy ? <ChevronIcon color={canSubmit ? palette.onPrimary : palette.inkMuted} size={15} direction="right" /> : undefined}
                  />
                </View>
              ) : (
                <GlassButton
                  label="以测试学员进入"
                  onPress={onSubmit}
                  icon={<ChevronIcon color={palette.onPrimary} size={15} direction="right" />}
                />
              )}
            </View>
          </GlassCard>

          {serverConfig ? <ServerConfigPanel mode={mode} config={serverConfig} /> : null}

          <Text style={styles.footnote}>
            {isOnline
              ? `无需姓名或学号 · 仅记录作答与把握度用于练习分析 · v${APP_VERSION}`
              : `未配置在线服务地址时自动运行离线样题 · v${APP_VERSION}`}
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
  highConfWrongCount = 0,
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
  highConfWrongCount?: number;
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
    <ScrollView contentContainerStyle={styles.homeScrollContent} showsVerticalScrollIndicator={false}>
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
              {onSignOut ? <NavPill label="退出" onPress={onSignOut} disabled={busy} accessibilityLabel="退出账号" /> : null}
            </View>
          )}
        />

        <GlassCard variant="glass" style={styles.heroCard}>
          <View style={styles.coverFrameHome}>
            <Image source={probabilityArt} style={styles.coverImage} resizeMode="cover" accessible={false} />
            <View aria-hidden style={styles.coverFade} />
            <View style={styles.coverOverlayTag}>
              <Text style={styles.coverOverlayText}>{questionCountLabel}</Text>
            </View>
          </View>

          <View style={styles.heroBody}>
            <View style={styles.topicHeader}>
              <View style={styles.topicTitleRow}>
                <LiquidHeading text="概率基础" />
                {summary.currentStreak >= 2 ? (
                  <StatusChip label={`连对 ${summary.currentStreak}`} tone="success" />
                ) : null}
              </View>
              <Text style={styles.topicTopicsLine}>
                古典概型 · 条件概率 · 独立与互斥 · 期望与方差
              </Text>
              <Text style={styles.helperText}>
                提交时顺手标记把握度，系统会在合适节点安排变式核实与反例探针。
              </Text>
            </View>

            {summary.count > 0 ? (
              <View style={styles.inlineStats}>
                <View style={styles.inlineStatCell}>
                  <Text style={[styles.inlineStatValue, tabularNums]}>{summary.count}</Text>
                  <Text style={type.caption}>累计已答</Text>
                </View>
                <View style={styles.inlineStatDivider} />
                <View style={styles.inlineStatCell}>
                  <Text style={[styles.inlineStatValue, styles.inlineStatPrimary, tabularNums]}>
                    {formatAccuracy(summary.baseAccuracy)}
                  </Text>
                  <Text style={type.caption}>主干正确率</Text>
                </View>
                <View style={styles.inlineStatDivider} />
                <View style={styles.inlineStatCell}>
                  <Text style={[styles.inlineStatValue, tabularNums]}>
                    {summary.averageTimeMs === null ? '—' : `${(summary.averageTimeMs / 1000).toFixed(1)}s`}
                  </Text>
                  <Text style={type.caption}>平均耗时</Text>
                </View>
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
              icon={!busy ? <ChevronIcon color={palette.onPrimary} size={15} direction="right" /> : undefined}
            />
          </View>
        </GlassCard>

        {summary.weakestKnowledgePoint ? (
          <Pressable
            accessibilityRole="button"
            onPress={onOpenReview}
            style={({ pressed }) => [styles.weakStrip, pressed && styles.pressed]}
          >
            <View style={styles.weakDot} />
            <Text style={styles.weakText}>
              建议关注：{knowledgeShortNames[summary.weakestKnowledgePoint.id]}（{formatAccuracy(summary.weakestKnowledgePoint.baseAccuracy ?? summary.weakestKnowledgePoint.accuracy)}）
            </Text>
            <ChevronIcon color={palette.warning} size={14} direction="right" />
          </Pressable>
        ) : null}

        <View style={styles.quickRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="错题巩固"
            disabled={busy || !onOpenReview}
            onPress={onOpenReview}
            android_ripple={{ color: palette.rippleTonal }}
            style={({ pressed }) => [styles.quickCard, pressed && !busy && styles.pressed]}
          >
            <View style={styles.quickIconBox}>
              <ReviewIcon color={palette.primary} size={19} />
            </View>
            <Text style={type.subtitle}>错题巩固</Text>
            <Text style={type.caption}>
              {highConfWrongCount > 0
                ? `${pendingMistakesCount} 题待攻克 · ${highConfWrongCount} 复查`
                : pendingMistakesCount > 0
                  ? `待攻克 ${pendingMistakesCount} 题`
                  : '暂无待攻克错题'}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="公式速查"
            disabled={busy || !onOpenFormulas}
            onPress={onOpenFormulas}
            android_ripple={{ color: palette.rippleTonal }}
            style={({ pressed }) => [styles.quickCard, pressed && !busy && styles.pressed]}
          >
            <View style={[styles.quickIconBox, styles.quickIconCerulean]}>
              <FormulaIcon color={palette.cerulean} size={19} />
            </View>
            <Text style={type.subtitle}>公式速查</Text>
            <Text style={type.caption}>4 大考点与易错点</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  entryScrollContent: {
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    paddingBottom: 40,
  },
  homeScrollContent: {
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    paddingBottom: floatingNavClearance,
  },
  column: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    gap: 12,
  },
  heroCard: {
    padding: 0,
    gap: 0,
    overflow: 'hidden',
    borderRadius: 32,
  },
  coverFrame: {
    width: '100%',
    aspectRatio: 1.72,
    maxHeight: 240,
    backgroundColor: '#C5EAE2',
    overflow: 'hidden',
  },
  coverFrameHome: {
    width: '100%',
    aspectRatio: 2.35,
    maxHeight: 156,
    backgroundColor: '#C5EAE2',
    overflow: 'hidden',
  },
  coverImage: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  } satisfies ImageStyle,
  coverFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 76,
    backgroundImage: 'linear-gradient(180deg, rgba(247,252,251,0) 0%, rgba(246,252,251,0.78) 100%)',
  },
  coverOverlayTag: {
    position: 'absolute',
    left: 16,
    top: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderWidth: 1,
    borderColor: palette.glassRimTop,
    ...webGlassBlur(16, 170),
  },
  coverOverlayText: {
    color: palette.ink,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
  },
  heroBody: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 16,
    gap: 12,
  },
  heroHeadingGroup: {
    gap: 6,
  },
  topicHeader: {
    gap: 6,
  },
  topicTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  topicTopicsLine: {
    color: palette.primary,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
  },
  helperText: {
    color: palette.inkSecondary,
    fontSize: 14,
    lineHeight: 21,
  },
  formGroup: {
    gap: 12,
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
    borderWidth: 1.2,
    borderColor: palette.border,
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    paddingLeft: 16,
    paddingRight: 6,
  },
  inputShellFocused: {
    borderColor: palette.primaryBright,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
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
    paddingHorizontal: 12,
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
    lineHeight: 18,
    textAlign: 'center',
    paddingHorizontal: space.sm,
  },

  serverCard: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: radius.xl,
    gap: 12,
  },
  serverHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
    minHeight: 40,
  },
  serverCopy: {
    flex: 1,
    gap: 2,
  },
  serverLabel: {
    color: palette.inkMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  serverValue: {
    color: palette.ink,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
  },
  serverToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.62)',
  },
  serverToggleText: {
    color: palette.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  serverBody: {
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderColor: palette.borderSubtle,
  },
  serverActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 2,
  },

  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  accountPill: {
    minHeight: 38,
    paddingHorizontal: 13,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.60)',
    borderWidth: 1,
    borderColor: palette.glassRim,
    justifyContent: 'center',
    maxWidth: 136,
  },
  accountText: {
    color: palette.ink,
    fontSize: 13,
    fontWeight: '700',
  },

  inlineStats: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.56)',
    borderWidth: 1,
    borderColor: palette.glassRim,
  },
  inlineStatCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  inlineStatDivider: {
    width: 1,
    height: 30,
    backgroundColor: palette.borderSubtle,
  },
  inlineStatValue: {
    color: palette.ink,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  inlineStatPrimary: {
    color: palette.primary,
  },

  weakStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: radius.lg,
    backgroundColor: palette.warningContainer,
    borderWidth: 1,
    borderColor: palette.warningBorder,
    ...webGlassBlur(16, 160),
  },
  weakDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: palette.warningBright,
  },
  weakText: {
    flex: 1,
    color: palette.warning,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
  },

  quickRow: {
    flexDirection: 'row',
    gap: 12,
  },
  quickCard: {
    flex: 1,
    minHeight: 86,
    paddingVertical: 13,
    paddingHorizontal: 14,
    gap: 3,
    justifyContent: 'center',
    borderRadius: radius.xl,
    backgroundColor: palette.surfaceElevated,
    backgroundImage: palette.surfaceElevatedGradient,
    borderWidth: 1,
    borderColor: palette.glassRim,
    borderTopColor: palette.glassRimTop,
    overflow: 'hidden',
    ...webGlassBlur(20, 170),
    ...glassShadow,
  },
  quickIconBox: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: palette.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  quickIconCerulean: {
    backgroundColor: palette.ceruleanContainer,
  },
  pressed: {
    opacity: 0.86,
  },
});
