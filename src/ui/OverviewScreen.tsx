import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { knowledgeNames, summarizeAttempts, type KnowledgePoint } from '../learning';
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
import { CheckIcon, ChevronIcon, CloseIcon } from './Icons';
import {
  floatingNavClearance,
  formatAccuracy,
  formatReasonLabel,
  knowledgeShortNames,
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
  highConfWrongCount = 0,
  onInspectKnowledgePoint,
  onInspectHighConfWrong,
}: {
  attempts: readonly Attempt[];
  backLabel?: string;
  onBack?: () => void;
  predictions?: readonly OnlineAttempt[];
  busy?: boolean;
  error?: string;
  onRetry?: () => void;
  highConfWrongCount?: number;
  onInspectKnowledgePoint?: (kp: KnowledgePoint) => void;
  onInspectHighConfWrong?: () => void;
}) {
  const summary = summarizeAttempts(attempts);

  return (
    <ScrollView
      contentContainerStyle={[styles.scrollContent, !onBack && styles.scrollWithDock]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.column}>
        <TopBar
          left={
            onBack && backLabel ? (
              <NavPill back label={backLabel} onPress={onBack} disabled={busy} />
            ) : (
              <BrandLockup />
            )
          }
          title="学习概览"
          subtitle="客观作答统计与模型估计参考分离呈现"
        />

        {busy ? <NoticeBanner message="正在更新作答记录…" tone="info" /> : null}
        <NoticeBanner message={error} tone="error" />
        {error && onRetry ? <GlassButton label="重新加载" onPress={onRetry} variant="tonal" /> : null}

        <GlassCard variant="elevated" style={styles.plane}>
          <View style={styles.cardHeader}>
            <Text accessibilityRole="header" style={type.title}>实际表现</Text>
            <StatusChip label="客观统计" tone="primary" />
          </View>

          {summary.count === 0 ? (
            <View style={styles.emptyBlock}>
              <Text style={type.subtitle}>还没有完成题目</Text>
              <Text style={styles.secondaryText}>
                完成第 1 道题后，这里会汇总你的累计题数、正确率、平均耗时以及 4 个知识点的信心与追问记录。
              </Text>
            </View>
          ) : (
            <>
              <View style={styles.heroMetricRow}>
                <View style={styles.heroPrimary}>
                  <Text style={[styles.heroValue, tabularNums]}>{formatAccuracy(summary.baseAccuracy)}</Text>
                  <Text style={styles.heroLabel}>
                    主干题正确率 · 答对 {summary.baseCorrectCount} / {summary.baseCount}
                    {summary.followupTotalCount > 0 ? `（另含 ${summary.followupTotalCount} 道追问）` : ''}
                  </Text>
                </View>
                {highConfWrongCount > 0 && onInspectHighConfWrong ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={onInspectHighConfWrong}
                    style={({ pressed }) => [styles.reviewPill, pressed && styles.pressed]}
                  >
                    <Text style={[styles.reviewPillValue, tabularNums]}>{highConfWrongCount}</Text>
                    <Text style={styles.reviewPillLabel}>值得复查</Text>
                    <ChevronIcon color={palette.review} size={13} direction="right" />
                  </Pressable>
                ) : null}
              </View>

              <View style={styles.subMetricStrip}>
                <View style={styles.subMetricCell}>
                  <Text style={[styles.subMetricValue, tabularNums]}>
                    {summary.byRole.base.count > 0 ? `${summary.byRole.base.correct}/${summary.byRole.base.count}` : '—'}
                  </Text>
                  <Text style={type.caption}>主干 · {formatAccuracy(summary.byRole.base.accuracy)}</Text>
                </View>
                <View style={styles.subMetricDivider} />
                <View style={styles.subMetricCell}>
                  <Text style={[styles.subMetricValue, tabularNums]}>
                    {summary.byRole.variant.count > 0 ? `${summary.byRole.variant.correct}/${summary.byRole.variant.count}` : '—'}
                  </Text>
                  <Text style={type.caption}>
                    {summary.byRole.variant.count > 0 ? `变式 · ${formatAccuracy(summary.byRole.variant.accuracy)}` : '变式 · 0 题'}
                  </Text>
                </View>
                <View style={styles.subMetricDivider} />
                <View style={styles.subMetricCell}>
                  <Text style={[styles.subMetricValue, tabularNums]}>
                    {summary.byRole.probe.count > 0 ? `${summary.byRole.probe.correct}/${summary.byRole.probe.count}` : '—'}
                  </Text>
                  <Text style={type.caption}>
                    {summary.byRole.probe.count > 0 ? `探针 · ${formatAccuracy(summary.byRole.probe.accuracy)}` : '探针 · 0 题'}
                  </Text>
                </View>
              </View>

              <View style={styles.subMetricStrip}>
                <View style={styles.subMetricCell}>
                  <Text style={[styles.subMetricValue, tabularNums]}>{formatAccuracy(summary.recentAccuracy)}</Text>
                  <Text style={type.caption}>近 5 题</Text>
                </View>
                <View style={styles.subMetricDivider} />
                <View style={styles.subMetricCell}>
                  <Text style={[styles.subMetricValue, tabularNums]}>
                    {summary.averageTimeMs === null ? '—' : `${(summary.averageTimeMs / 1000).toFixed(1)}s`}
                  </Text>
                  <Text style={type.caption}>平均耗时</Text>
                </View>
                <View style={styles.subMetricDivider} />
                <View style={styles.subMetricCell}>
                  <Text style={[styles.subMetricValue, tabularNums]}>
                    {summary.currentStreak} / {summary.bestStreak}
                  </Text>
                  <Text style={type.caption}>连对 / 最高</Text>
                </View>
              </View>
            </>
          )}

          {summary.recentTimeline.length > 0 ? (
            <View style={styles.timelineBlock}>
              <View style={styles.timelineHeader}>
                <Text style={styles.sectionLabel}>近期作答走势</Text>
                <Text style={[type.caption, tabularNums]}>
                  提示 {formatAccuracy(summary.hintRate)} · 改选 {formatAccuracy(summary.optionChangeRate)}
                </Text>
              </View>
              <View style={styles.timelineRow}>
                {summary.recentTimeline.map((ok, index) => (
                  <View
                    key={index}
                    accessibilityLabel={ok ? '答对' : '答错'}
                    style={[styles.timelineDot, ok ? styles.timelineDotOk : styles.timelineDotErr]}
                  >
                    {ok
                      ? <CheckIcon color={palette.success} size={11} />
                      : <CloseIcon color={palette.error} size={10} />}
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </GlassCard>

        <GlassCard variant="glass" style={styles.plane}>
          <View style={styles.cardHeader}>
            <Text accessibilityRole="header" style={type.title}>知识点与信心回顾</Text>
            {summary.followupTotalCount > 0 ? (
              <Text style={[type.caption, tabularNums]}>
                变式 {summary.byRole.variant.correct}/{summary.byRole.variant.count} · 探针 {summary.byRole.probe.correct}/{summary.byRole.probe.count}
              </Text>
            ) : null}
          </View>

          <View style={styles.list}>
            {summary.knowledgePoints.map((kp, idx) => {
              const interactive = Boolean(onInspectKnowledgePoint && kp.count > 0);
              const content = (
                <View style={[styles.knowledgeRow, idx === 0 && styles.knowledgeRowFirst]}>
                  <View style={styles.knowledgeTop}>
                    <Text style={styles.knowledgeName}>{knowledgeShortNames[kp.id]}</Text>
                    <View style={styles.knowledgeRight}>
                      <Text style={[styles.knowledgeStat, tabularNums]}>
                        {kp.baseCount ? `主干 ${formatAccuracy(kp.baseAccuracy)} · ${kp.baseCorrectCount}/${kp.baseCount}` : '未作答'}
                      </Text>
                      {interactive ? <ChevronIcon color={palette.inkMuted} size={13} direction="right" /> : null}
                    </View>
                  </View>
                  <GlassProgressBar
                    completed={kp.baseAccuracy === null ? 0 : Math.round(kp.baseAccuracy * 100)}
                    total={100}
                    label={`${kp.name}主干正确率`}
                  />
                  {kp.ratedCount > 0 ? (
                    <Text style={[styles.confLine, tabularNums]}>
                      高信心 {kp.highConfCount} 次（错 {kp.highConfWrongCount}）· 非高信心答对 {kp.lowConfCorrectCount}
                      {kp.byRole.variant.count > 0 ? ` · 变式 ${kp.byRole.variant.correct}/${kp.byRole.variant.count}` : ''}
                      {kp.byRole.probe.count > 0 ? ` · 探针 ${kp.byRole.probe.correct}/${kp.byRole.probe.count}` : ''}
                    </Text>
                  ) : null}
                </View>
              );

              return interactive ? (
                <Pressable
                  key={kp.id}
                  accessibilityRole="button"
                  accessibilityLabel={`查看${kp.name}原题记录`}
                  onPress={() => onInspectKnowledgePoint?.(kp.id)}
                  style={({ pressed }) => pressed && styles.pressed}
                >
                  {content}
                </Pressable>
              ) : (
                <View key={kp.id}>{content}</View>
              );
            })}
          </View>

          <Text style={type.caption}>
            单次失误不代表没学会{onInspectKnowledgePoint ? '，点按已作答知识点可回看原题。' : '。'}
          </Text>
        </GlassCard>

        <GlassCard variant="model" style={styles.plane}>
          <View style={styles.cardHeader}>
            <Text accessibilityRole="header" style={type.title}>模型估计</Text>
            <StatusChip label="算法参考" tone="info" />
          </View>

          <Text style={styles.secondaryText}>
            由历史行为模型估计的答题前预测正确率，仅作选题参考，不代表真实掌握度。
          </Text>

          {predictions.length > 0 ? (
            <View style={styles.list}>
              {predictions.map((prediction, idx) => (
                <View key={prediction.knowledge_point} style={[styles.modelRow, idx === 0 && styles.knowledgeRowFirst]}>
                  <View style={styles.knowledgeTop}>
                    <Text style={styles.knowledgeName}>{knowledgeNames[prediction.knowledge_point]}</Text>
                    <View style={styles.modelRight}>
                      <StatusChip label={formatReasonLabel(prediction.decision_reason)} tone="info" />
                      <Text style={[styles.modelProb, tabularNums]}>{formatAccuracy(prediction.predicted_prob)}</Text>
                    </View>
                  </View>
                  <GlassProgressBar
                    completed={Math.round((prediction.predicted_prob ?? 0) * 100)}
                    total={100}
                    tone="cerulean"
                    label={`${knowledgeNames[prediction.knowledge_point]}模型估计`}
                  />
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.modelEmptyText}>
              暂无预测记录。当前处于离线样题、采集阶段或冷启动阶段，模型启用后将在此展示各知识点的最新预测概率。
            </Text>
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
    paddingBottom: 40,
  },
  scrollWithDock: {
    paddingBottom: floatingNavClearance,
  },
  column: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    gap: 16,
  },
  plane: {
    padding: 20,
    gap: 16,
    borderRadius: radius.xxl,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  emptyBlock: {
    paddingVertical: 10,
    gap: 4,
  },
  secondaryText: {
    color: palette.inkSecondary,
    fontSize: 14,
    lineHeight: 21,
  },
  heroMetricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
  },
  heroPrimary: {
    gap: 2,
  },
  heroValue: {
    color: palette.primary,
    fontSize: 44,
    lineHeight: 50,
    fontWeight: '800',
    letterSpacing: -1,
  },
  heroLabel: {
    color: palette.inkSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  reviewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.pill,
    backgroundColor: palette.reviewContainer,
    borderWidth: 1,
    borderColor: palette.reviewBorder,
  },
  reviewPillValue: {
    color: palette.review,
    fontSize: 16,
    fontWeight: '800',
  },
  reviewPillLabel: {
    color: palette.review,
    fontSize: 12,
    fontWeight: '700',
  },
  subMetricStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 14,
    borderTopWidth: 1,
    borderColor: palette.borderSubtle,
  },
  subMetricCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  subMetricDivider: {
    width: 1,
    height: 28,
    backgroundColor: palette.borderSubtle,
  },
  subMetricValue: {
    color: palette.ink,
    fontSize: 19,
    lineHeight: 24,
    fontWeight: '800',
  },
  timelineBlock: {
    paddingTop: 14,
    borderTopWidth: 1,
    borderColor: palette.borderSubtle,
    gap: 10,
  },
  timelineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
  },
  sectionLabel: {
    color: palette.ink,
    fontSize: 13,
    fontWeight: '700',
  },
  timelineRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  timelineDot: {
    width: 24,
    height: 24,
    borderRadius: 8,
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
  list: {
    gap: 0,
  },
  knowledgeRow: {
    paddingVertical: 14,
    borderTopWidth: 1,
    borderColor: palette.borderSubtle,
    gap: 8,
  },
  knowledgeRowFirst: {
    borderTopWidth: 0,
    paddingTop: 4,
  },
  knowledgeTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: space.sm,
  },
  knowledgeName: {
    color: palette.ink,
    fontSize: 15,
    fontWeight: '700',
  },
  knowledgeRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  knowledgeStat: {
    color: palette.inkSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  confLine: {
    color: palette.inkMuted,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
  },
  modelRow: {
    paddingVertical: 12,
    borderTopWidth: 1,
    borderColor: palette.borderModel,
    gap: 8,
  },
  modelRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modelProb: {
    color: palette.cerulean,
    fontSize: 15,
    fontWeight: '800',
  },
  modelEmptyText: {
    color: palette.inkSecondary,
    fontSize: 13,
    lineHeight: 20,
    paddingTop: 10,
    borderTopWidth: 1,
    borderColor: palette.borderModel,
  },
  pressed: {
    opacity: 0.84,
  },
});
