import { useRef, useState, type ComponentRef } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import type { StudyPreferences } from '../study';
import { NoticeBanner, TopBar } from './components';
import { FormulaAccordionList } from './FormulaSheet';
import { ChevronIcon, ProfileIcon, ServerIcon } from './Icons';
import { APP_VERSION, palette, radius, space, tabularNums, touchMin, type } from './tokens';

function PreferenceRow({
  title,
  description,
  value,
  onChange,
}: {
  title: string;
  description: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <View style={styles.preference}>
      <Pressable
        accessible={false}
        tabIndex={-1}
        onPress={() => onChange(!value)}
        style={({ pressed }) => [styles.preferenceCopy, pressed && styles.pressed]}
      >
        <Text style={type.subtitle}>{title}</Text>
        <Text style={styles.secondaryText}>{description}</Text>
      </Pressable>
      <Switch
        accessibilityLabel={title}
        accessibilityHint={description}
        value={value}
        hitSlop={10}
        onValueChange={onChange}
        trackColor={{ false: palette.inkMuted, true: palette.primary }}
        thumbColor={palette.onPrimary}
        {...(Platform.OS === 'web' ? { activeThumbColor: palette.onPrimary } : {})}
      />
    </View>
  );
}

export function ProfileScreen({
  mode,
  accountName,
  serverUrl,
  attemptCount,
  bookmarkCount,
  masteredCount,
  preferences,
  onUpdatePreferences,
  onClearLocalStudy,
  onSignOutOrEntry,
}: {
  mode: 'online' | 'offline';
  accountName: string;
  serverUrl?: string;
  attemptCount: number;
  bookmarkCount: number;
  masteredCount: number;
  preferences: StudyPreferences;
  onUpdatePreferences: (patch: Partial<StudyPreferences>) => void;
  onClearLocalStudy: () => void;
  onSignOutOrEntry: () => void;
}) {
  const [clearState, setClearState] = useState<'idle' | 'confirm' | 'cleared'>('idle');
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const isOnline = mode === 'online';

  return (
    <ScrollView ref={scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <TopBar title="我的" right={<Text style={type.label}>知练 v{APP_VERSION}</Text>} />

      <View style={styles.account}>
        <View style={styles.identity}>
          <View style={styles.avatar}>
            <ProfileIcon color={palette.ink} size={28} />
          </View>
          <View style={styles.accountName}>
            <Text style={type.title}>{accountName}</Text>
            <Text style={styles.secondaryText} selectable={isOnline}>
              {isOnline ? serverUrl || '在线练习' : '离线模式 · 本机练习'}
            </Text>
          </View>
        </View>

        <View style={styles.statStrip}>
          <View style={styles.statCell}>
            <Text style={[styles.statValue, tabularNums]}>{attemptCount}</Text>
            <Text style={type.label}>累计作答</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCell}>
            <Text style={[styles.statValue, tabularNums]}>{bookmarkCount}</Text>
            <Text style={type.label}>已收藏</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCell}>
            <Text style={[styles.statValue, tabularNums]}>{masteredCount}</Text>
            <Text style={type.label}>已攻克</Text>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityHint={isOnline ? '返回入口，可更换服务地址' : '返回入口，可连接在线服务'}
          onPress={onSignOutOrEntry}
          android_ripple={{ color: palette.rippleTonal }}
          style={({ pressed }) => [styles.service, pressed && styles.pressed]}
        >
          <ServerIcon color={palette.ink} size={22} />
          <Text style={styles.serviceText}>{isOnline ? '退出账号并返回入口' : '返回入口，连接在线服务'}</Text>
          <ChevronIcon color={palette.ink} direction="right" />
        </Pressable>
      </View>

      <View style={styles.group}>
        <Text accessibilityRole="header" style={type.title}>练习偏好</Text>
        <View style={styles.preferences}>
          <PreferenceRow
            title="显示答题计时"
            description="隐藏后仍会记录答题耗时"
            value={preferences.showTimer}
            onChange={showTimer => onUpdatePreferences({ showTimer })}
          />
          <View style={styles.divider} />
          <PreferenceRow
            title="触感反馈"
            description="在 Android 上选答或提交时轻震"
            value={preferences.haptics}
            onChange={haptics => onUpdatePreferences({ haptics })}
          />
        </View>
      </View>

      <View style={styles.group}>
        <Text accessibilityRole="header" style={type.title}>公式速查</Text>
        <FormulaAccordionList />
      </View>

      {clearState === 'cleared' ? (
        <NoticeBanner tone="info" message="已清空本机收藏与重练标记，作答记录已保留。" />
      ) : clearState === 'confirm' ? (
        <View style={styles.confirmBox} onLayout={() => scroll.current?.scrollToEnd({ animated: false })}>
          <Text accessibilityRole="alert" style={type.subtitle}>清空本机收藏与重练标记？</Text>
          <Text style={styles.secondaryText}>
            清空后无法撤销。作答记录和练习偏好会保留，正式练习中已答对的错题仍显示为已攻克。
          </Text>
          <View style={styles.confirmActions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setClearState('idle')}
              style={({ pressed }) => [styles.action, pressed && styles.pressed]}
            >
              <Text style={type.subtitle}>取消</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                onClearLocalStudy();
                setClearState('cleared');
              }}
              style={({ pressed }) => [styles.action, styles.destructive, pressed && styles.pressed]}
            >
              <Text style={[type.subtitle, styles.confirmText]}>确认清空</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={() => setClearState('confirm')}
          style={({ pressed }) => [styles.clear, pressed && styles.pressed]}
        >
          <Text style={styles.clearText}>清空本机收藏与重练标记</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: space.xl,
    paddingBottom: space.xxl,
    gap: space.xl,
  },
  account: {
    paddingHorizontal: space.lg,
    paddingTop: space.lg,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: radius.md,
    backgroundColor: palette.surfaceOption,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.accent,
  },
  accountName: { flex: 1, gap: 2 },
  secondaryText: { color: palette.inkSecondary, fontSize: 13, lineHeight: 20 },
  statStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space.lg,
  },
  statCell: { flex: 1, alignItems: 'center', gap: 2 },
  statDivider: { width: 1, height: 28, backgroundColor: palette.borderSubtle },
  statValue: { ...type.headline, color: palette.primary },
  service: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderTopWidth: 1,
    borderColor: palette.borderSubtle,
  },
  serviceText: { ...type.subtitle, fontSize: 15, flex: 1 },
  group: { gap: space.sm },
  preferences: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surfaceOption,
    paddingHorizontal: space.lg,
  },
  preference: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  preferenceCopy: { flex: 1, paddingVertical: space.md, gap: 2 },
  divider: { height: 1, backgroundColor: palette.borderSubtle },
  clear: {
    minHeight: touchMin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearText: { ...type.label, color: palette.error, fontSize: 14 },
  confirmBox: {
    padding: space.lg,
    borderRadius: radius.md,
    backgroundColor: palette.errorContainer,
    borderWidth: 1,
    borderColor: palette.errorBorder,
    gap: space.sm,
  },
  confirmActions: { flexDirection: 'row', gap: space.sm, marginTop: space.xs },
  action: {
    flex: 1,
    minHeight: touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
    backgroundColor: palette.surfaceOption,
    borderWidth: 1,
    borderColor: palette.border,
  },
  destructive: { backgroundColor: palette.error, borderColor: palette.error },
  confirmText: { color: palette.onPrimary },
  pressed: { opacity: 0.72 },
});
