import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { knowledgeNames, summarizeAttempts } from '../learning';
import type { OnlineAttempt } from '../online';
import type { Attempt } from '../practice';
import {
  BrandLockup,
  GlassButton,
  GlassCard,
  GlassProgressBar,
  NavPill,
  NoticeBanner,
  StatusChip,
  TopBar,
} from './components';
import {
  formatAccuracy,
  formatReasonLabel,
  palette,
  radius,
  space,
  tabularNums,
  type,
} from './tokens';

export function OverviewScreen({
  attempts,
  backLabel,
  onBack,
  predictions = [],
  busy = false,
  error = '',
  onRetry,
}: {
  attempts: readonly Attempt[];
  backLabel?: string;
  onBack?: () => void;
  predictions?: readonly OnlineAttempt[];
  busy?: boolean;
  error?: string;
  onRetry?: () => void;
}) {
  const summary = summarizeAttempts(attempts);
  const metrics = [
    { label: '总正确率', value: formatAccuracy(summary.accuracy), highlight: true },
    { label: '累计答题', value: `${summary.count} 题`, highlight: false },
    { label: '近 5 题正确率', value: formatAccuracy(summary.recentAccuracy), highlight: false },
    {
      label: '平均耗时',
      value: summary.averageTimeMs === null ? '—' : `${(summary.averageTimeMs / 1000).toFixed(1)} 秒`,
      highlight: false,
    },
  ];

  return (
    <ScrollView contentContainerStyle={styles.scrollContent}>
      <View style={styles.column}>
        <TopBar
          left={
            onBack && backLabel ? (
              <NavPill label={`‹ ${backLabel}`} onPress={onBack} disabled={busy} />
            ) : (
              <BrandLockup />
            )
          }
          title="学习概览"
          subtitle="客观作答统计与模型预测参考"
        />

        {busy ? (
          <NoticeBanner message="正在更新作答记录…" tone="info" />
        ) : null}

        <NoticeBanner message={error} tone="error" />
        {error && onRetry ? (
          <GlassButton label="重新加载" onPress={onRetry} variant="tonal" />
        ) : null}

        <GlassCard variant="elevated">
          <View style={styles.cardHeader}>
            <Text accessibilityRole="header" style={type.title}>
              实际表现
            </Text>
            <StatusChip label="客观统计" tone="primary" />
          </View>

          {summary.count === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={type.subtitle}>还没有完成题目</Text>
              <Text style={styles.secondaryText}>
                完成第 1 道题后，这里会汇总你的累计题数、近期正确率、平均耗时以及 4 个知识点的掌握分布。
              </Text>
            </View>
          ) : (
            <View style={styles.metricGrid}>
              {metrics.map(({ label, value, highlight }) => (
                <View key={label} style={[styles.metricTile, highlight && styles.metricTileHighlight]}>
                  <Text style={type.label}>{label}</Text>
                  <Text style={[styles.metricValue, tabularNums]}>{value}</Text>
                </View>
              ))}
            </View>
          )}

          {summary.recentTimeline.length > 0 ? (
            <View style={styles.timelineBox}>
              <View style={styles.timelineHeader}>
                <Text style={styles.sectionTitle}>近期作答走势</Text>
                <Text style={[type.caption, tabularNums]}>
                  当前连对 {summary.currentStreak} · 最高 {summary.bestStreak}
                </Text>
              </View>
              <View style={styles.timelineRow}>
                {summary.recentTimeline.map((ok, index) => (
                  <View
                    key={index}
                    accessibilityLabel={ok ? '答对' : '答错'}
                    style={[styles.timelineDot, ok ? styles.timelineDotOk : styles.timelineDotErr]}
                  >
                    <Text style={[styles.timelineDotText, ok ? styles.timelineTextOk : styles.timelineTextErr]}>
                      {ok ? '对' : '错'}
                    </Text>
                  </View>
                ))}
              </View>
              <Text style={[type.caption, tabularNums]}>
                提示使用率 {formatAccuracy(summary.hintRate)} · 选项改选率 {formatAccuracy(summary.optionChangeRate)}
              </Text>
            </View>
          ) : null}

          <Text accessibilityRole="header" style={styles.sectionTitle}>
            知识点正确率
          </Text>

          <View style={styles.list}>
            {summary.knowledgePoints.map(({ name, count, accuracy }) => (
              <View key={name} style={styles.knowledgeRow}>
                <View style={styles.knowledgeTop}>
                  <Text style={styles.knowledgeName}>{name}</Text>
                  <Text style={[styles.knowledgeStat, tabularNums]}>
                    {count ? `${formatAccuracy(accuracy)} · ${count} 题` : '未作答'}
                  </Text>
                </View>
                <GlassProgressBar
                  completed={accuracy === null ? 0 : Math.round(accuracy * 100)}
                  total={100}
                  label={`${name}正确率`}
                />
              </View>
            ))}
          </View>
        </GlassCard>

        <GlassCard variant="model">
          <View style={styles.cardHeader}>
            <Text accessibilityRole="header" style={type.title}>
              模型估计
            </Text>
            <StatusChip label="算法参考" tone="info" />
          </View>

          <Text style={styles.secondaryText}>
            由历史行为模型估计的答题前预测正确率，仅作选题参考，不代表真实掌握度。
          </Text>

          {predictions.length > 0 ? (
            <View style={styles.list}>
              {predictions.map(prediction => (
                <View key={prediction.knowledge_point} style={styles.modelRow}>
                  <View style={styles.knowledgeTop}>
                    <Text style={styles.knowledgeName}>
                      {knowledgeNames[prediction.knowledge_point]}
                    </Text>
                    <View style={styles.modelRight}>
                      <StatusChip label={formatReasonLabel(prediction.decision_reason)} tone="info" />
                      <Text style={[styles.modelProb, tabularNums]}>
                        {formatAccuracy(prediction.predicted_prob)}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.modelTrack}>
                    <View
                      style={[
                        styles.modelFill,
                        { width: `${Math.round((prediction.predicted_prob ?? 0) * 100)}%` },
                      ]}
                    />
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.modelEmpty}>
              <Text style={styles.secondaryText}>
                暂无预测记录。当前处于离线样题、采集阶段或冷启动阶段，模型启用后将在此展示各知识点的最新预测概率。
              </Text>
            </View>
          )}
        </GlassCard>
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
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  emptyBox: {
    padding: space.lg,
    borderRadius: radius.md,
    backgroundColor: palette.surfaceTonal,
    borderWidth: 1,
    borderColor: palette.borderSubtle,
    gap: space.xs,
  },
  secondaryText: {
    color: palette.inkSecondary,
    fontSize: 14,
    lineHeight: 21,
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  metricTile: {
    flexBasis: '47%',
    flexGrow: 1,
    padding: space.md,
    gap: space.xs,
    borderRadius: radius.md,
    backgroundColor: palette.surfaceTonal,
    borderWidth: 1,
    borderColor: palette.borderSubtle,
  },
  metricTileHighlight: {
    backgroundColor: palette.primaryContainer,
    borderColor: '#BCEAD9',
  },
  metricValue: {
    color: palette.ink,
    fontSize: 25,
    lineHeight: 33,
    fontWeight: '800',
  },
  sectionTitle: {
    color: palette.ink,
    fontSize: 16,
    lineHeight: 23,
    fontWeight: '700',
    marginTop: space.xs,
  },
  list: {
    gap: space.xs,
  },
  knowledgeRow: {
    paddingVertical: space.sm,
    borderTopWidth: 1,
    borderColor: palette.borderSubtle,
    gap: space.sm,
  },
  knowledgeTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  knowledgeName: {
    color: palette.ink,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
  },
  knowledgeStat: {
    color: palette.inkSecondary,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
  },
  modelRow: {
    paddingVertical: space.sm,
    borderTopWidth: 1,
    borderColor: palette.borderModel,
    gap: space.sm,
  },
  modelRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  modelProb: {
    color: palette.info,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '800',
  },
  modelTrack: {
    height: 6,
    width: '100%',
    borderRadius: radius.pill,
    backgroundColor: '#D6E7F5',
    overflow: 'hidden',
  },
  modelFill: {
    height: '100%',
    borderRadius: radius.pill,
    backgroundColor: palette.info,
  },
  modelEmpty: {
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: '#FFFFFFB8',
    borderWidth: 1,
    borderColor: palette.borderModel,
  },
  timelineBox: {
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: palette.surfaceTonal,
    borderWidth: 1,
    borderColor: palette.borderSubtle,
    gap: space.sm,
  },
  timelineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: space.xs,
  },
  timelineRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  timelineDot: {
    width: 24,
    height: 24,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  timelineDotOk: {
    backgroundColor: palette.successContainer,
    borderColor: palette.successBorder,
  },
  timelineDotErr: {
    backgroundColor: palette.errorContainer,
    borderColor: palette.errorBorder,
  },
  timelineDotText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '800',
  },
  timelineTextOk: {
    color: palette.success,
  },
  timelineTextErr: {
    color: palette.error,
  },
});
