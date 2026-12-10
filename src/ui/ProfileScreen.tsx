import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import type { StudyPreferences } from '../study';
import { BrandLockup, GlassButton, GlassCard, NoticeBanner, StatusChip, TopBar } from './components';
import { FormulaAccordionList } from './FormulaSheet';
import { palette, radius, space, tabularNums, touchMin, type } from './tokens';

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
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearedNotice, setClearedNotice] = useState(false);
  const isOnline = mode === 'online';

  return (
    <ScrollView contentContainerStyle={styles.scrollContent}>
      <View style={styles.column}>
        <TopBar
          left={<BrandLockup />}
          right={<StatusChip label={isOnline ? '在线练习' : '离线预览'} tone={isOnline ? 'primary' : 'neutral'} />}
          title="我的"
          subtitle="账号信息、练习偏好与概率速查"
        />

        <GlassCard variant="glass">
          <View style={styles.accountRow}>
            <View style={styles.accountCopy}>
              <Text style={type.headline}>{accountName}</Text>
              <Text numberOfLines={1} style={styles.secondaryText}>
                {isOnline && serverUrl ? `服务地址：${serverUrl}` : '离线样题模式 · 数据仅保存在本机'}
              </Text>
            </View>
          </View>

          <View style={styles.statGrid}>
            <View style={styles.statCell}>
              <Text style={type.caption}>累计作答</Text>
              <Text style={[styles.statValue, tabularNums]}>{attemptCount} 题</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCell}>
              <Text style={type.caption}>已收藏</Text>
              <Text style={[styles.statValue, tabularNums]}>{bookmarkCount} 题</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCell}>
              <Text style={type.caption}>已攻克</Text>
              <Text style={[styles.statValue, tabularNums]}>{masteredCount} 题</Text>
            </View>
          </View>

          <GlassButton
            variant="tonal"
            label={isOnline ? '退出账号 / 更换服务地址' : '返回入口 / 连接在线服务'}
            onPress={onSignOutOrEntry}
          />
        </GlassCard>

        <GlassCard variant="elevated">
          <Text accessibilityRole="header" style={type.title}>
            练习偏好
          </Text>

          <View style={styles.switchRow}>
            <View style={styles.switchCopy}>
              <Text style={styles.switchTitle}>答题页显示实时计时</Text>
              <Text style={styles.secondaryText}>关闭后仅隐藏顶部计时胶囊，后台仍记录作答耗时</Text>
            </View>
            <Switch
              accessibilityLabel="答题页显示实时计时"
              value={preferences.showTimer}
              onValueChange={value => onUpdatePreferences({ showTimer: value })}
              trackColor={{ false: palette.border, true: palette.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={[styles.switchRow, styles.switchRowBorder]}>
            <View style={styles.switchCopy}>
              <Text style={styles.switchTitle}>答题触感震动反馈</Text>
              <Text style={styles.secondaryText}>在 Android 设备上选择选项和提交答案时提供轻震动反馈</Text>
            </View>
            <Switch
              accessibilityLabel="答题触感震动反馈"
              value={preferences.haptics}
              onValueChange={value => onUpdatePreferences({ haptics: value })}
              trackColor={{ false: palette.border, true: palette.primary }}
              thumbColor="#FFFFFF"
            />
          </View>

          {clearedNotice ? (
            <NoticeBanner tone="info" message="已清空本机收藏与错题攻克状态，后端实验作答数据未受影响。" />
          ) : null}

          {confirmClear ? (
            <View style={styles.confirmBox}>
              <Text style={styles.switchTitle}>确认清空本机收藏与攻克记录？</Text>
              <Text style={styles.secondaryText}>此操作仅重置本机标记，不会删除服务器历史作答。</Text>
              <View style={styles.confirmActions}>
                <GlassButton
                  compact
                  variant="ghost"
                  label="取消"
                  onPress={() => setConfirmClear(false)}
                />
                <GlassButton
                  compact
                  label="确认清空"
                  onPress={() => {
                    onClearLocalStudy();
                    setConfirmClear(false);
                    setClearedNotice(true);
                  }}
                />
              </View>
            </View>
          ) : (
            <GlassButton
              variant="ghost"
              label="清空本地收藏与错题攻克记录"
              onPress={() => {
                setClearedNotice(false);
                setConfirmClear(true);
              }}
            />
          )}
        </GlassCard>

        <View style={styles.formulaSection}>
          <Text accessibilityRole="header" style={type.title}>
            概率公式与易错点速查
          </Text>
          <FormulaAccordionList />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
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
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  accountCopy: {
    flex: 1,
    gap: 4,
  },
  secondaryText: {
    color: palette.inkSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  statGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space.md,
    paddingHorizontal: space.sm,
    borderRadius: radius.md,
    backgroundColor: palette.surfaceTonal,
    borderWidth: 1,
    borderColor: palette.borderSubtle,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: palette.border,
  },
  statValue: {
    color: palette.ink,
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '800',
  },
  switchRow: {
    minHeight: touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    paddingVertical: space.xs,
  },
  switchRowBorder: {
    paddingTop: space.md,
    borderTopWidth: 1,
    borderColor: palette.borderSubtle,
  },
  switchCopy: {
    flex: 1,
    gap: 2,
  },
  switchTitle: {
    color: palette.ink,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '700',
  },
  confirmBox: {
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: palette.warningContainer,
    borderWidth: 1,
    borderColor: palette.warningBorder,
    gap: space.sm,
  },
  confirmActions: {
    flexDirection: 'row',
    gap: space.sm,
    paddingTop: space.xs,
  },
  formulaSection: {
    gap: space.md,
  },
});
