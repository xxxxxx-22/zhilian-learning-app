import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Text as Label } from 'react-native-svg';
import { buildTrail, confidenceLabels, knowledgeNames, summarizeAttempts, type KnowledgePoint } from '../learning';
import type { OnlineAttempt } from '../online';
import type { Attempt } from '../practice';
import { TrailReview } from './PracticeTrail';
import { StudyCat } from './LandingScreens';
import { GlassButton, GlassCard, MarkedTitle, NavPill, NoticeBanner, TopBar } from './components';
import { BookmarkIcon, ChevronIcon, TopicIcon } from './Icons';
import { formatAccuracy, formatReasonLabel, knowledgeShortNames, palette, radius, space, tabularNums, type } from './tokens';

const roles = [
  ['base', '主干'],
  ['variant', '变式'],
  ['probe', '探针'],
] as const;

function AccuracyTrend({ values, count }: { values: number[]; count: number }) {
  if (!values.length) return <Text style={[type.label, styles.chart]}>完成一道主干题后，可以在这里查看正确率走势。</Text>;
  const points = values.map((value, i) => ({
    x: values.length === 1 ? 123 : 40 + i * 166 / (values.length - 1),
    y: 12 + (1 - value) * 85,
  }));
  const start = count - values.length + 1;
  const summary = values.map((p, i) => `第${i + start}题 ${formatAccuracy(p)}`).join('，');
  return (
    <View style={styles.chart} accessible accessibilityLabel={`主干累计正确率，${summary}`}>
      <Svg width="100%" height={119} viewBox="0 0 218 125" aria-hidden>
        {[100, 50, 0].map((tick, i) => (
          <Path key={tick} d={`M40 ${12 + i * 42.5}H209`} stroke={palette.border} strokeDasharray="3 4" fill="none" />
        ))}
        {[100, 50, 0].map((tick, i) => (
          <Label key={tick} x={32} y={16 + i * 42.5} fontSize={12} textAnchor="end" fill={palette.inkMuted}>{`${tick}%`}</Label>
        ))}
        {points.length > 1 && (
          <Path d={'M' + points.map(p => `${p.x} ${p.y}`).join('L')} fill="none"
            stroke={palette.primary} strokeWidth={3} strokeLinejoin="round" />
        )}
        {points.map(({ x, y }, i) => (
          <Circle key={i} cx={x} cy={y} r={i === points.length - 1 ? 5.3 : 3.9}
            fill={i === points.length - 1 ? palette.accent : palette.canvas} stroke={palette.primary} strokeWidth={2.5} />
        ))}
        {start !== count && <Label x={40} y={119} fontSize={12} fill={palette.inkMuted}>{`第${start}题`}</Label>}
        <Label x={start === count ? 145 : 209} y={119} textAnchor="end" fontSize={12} fill={palette.inkMuted}>{`第${count}题`}</Label>
      </Svg>
    </View>
  );
}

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
  onGoPractice,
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
  onGoPractice?: () => void;
}) {
  const summary = summarizeAttempts(attempts);
  const steps = buildTrail(attempts);
  const metrics = [
    [`近 ${Math.min(5, summary.count)} 题正确率`, formatAccuracy(summary.recentAccuracy)],
    ['平均耗时', summary.averageTimeMs === null ? '—' : `${(summary.averageTimeMs / 1000).toFixed(1)} 秒`],
    ['连对 / 最高', `${summary.currentStreak} / ${summary.bestStreak}`],
  ];

  if (!summary.count) {
    return (
      <ScrollView contentContainerStyle={styles.column}>
        {onBack && backLabel && <NavPill back label={backLabel} onPress={onBack} disabled={busy} />}
        <TopBar title="学习概览" />
        <NoticeBanner message={error} />
        {error && onRetry && <GlassButton label="重新加载" onPress={onRetry} disabled={busy} />}
        <View style={styles.empty}>
          <StudyCat size={175} />
          <View><MarkedTitle>{busy ? '正在更新作答记录…' : '练完第一题，再来看看'}</MarkedTitle></View>
          <Text style={[styles.secondary, { textAlign: 'center' }]}>答题后，这里会记录正确率走势、每次追问的结果，以及你在不同把握度下的表现。</Text>
          {onGoPractice && <GlassButton label="去练习" onPress={onGoPractice} disabled={busy} />}
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.column} showsVerticalScrollIndicator={false}>
      {onBack && backLabel ? <NavPill back label={backLabel} onPress={onBack} disabled={busy} /> : null}
      <TopBar title="学习概览" right={<Text style={type.label}>累计作答 {summary.count} 题</Text>} />

      {busy ? <NoticeBanner message="正在更新作答记录…" tone="info" /> : null}
      <NoticeBanner message={error} tone="error" />
      {error && onRetry ? <GlassButton label="重新加载" onPress={onRetry} variant="tonal" /> : null}

      <View style={styles.scores}>
        <View style={styles.scoreColumn}>
          <Text style={styles.score}>{formatAccuracy(summary.baseAccuracy)}</Text>
          <MarkedTitle>主干正确率</MarkedTitle>
          <Text style={[type.subtitle, tabularNums]}>{summary.baseCorrectCount} / {summary.baseCount}</Text>
        </View>
        <AccuracyTrend values={summary.baseTrend} count={summary.baseCount} />
      </View>

      <View style={styles.group}>
        <View style={styles.between}>
          <MarkedTitle>把握度与正确率</MarkedTitle>
          <Text style={type.caption}>主干答对 / 已答</Text>
        </View>
        {(['guess', 'unsure', 'sure'] as const).map(tier => {
          const { count, correct, accuracy } = summary.byConfidence[tier];
          return (
            <View key={tier} style={styles.confRow} accessible
              accessibilityLabel={`${confidenceLabels[tier]}，${count ? `${count} 题中答对 ${correct} 题，正确率 ${formatAccuracy(accuracy)}` : '暂无记录'}`}>
              <Text style={[type.label, styles.confLabel]}>{confidenceLabels[tier]}</Text>
              <View style={styles.track}>
                {accuracy !== null && (
                  <View style={[styles.value, { width: `${accuracy * 100}%` }]}>
                    <View style={styles.knob} />
                  </View>
                )}
              </View>
              <Text style={[type.caption, tabularNums, styles.fraction]}>{count ? `${correct}/${count}` : '未选'}</Text>
              <Text style={[type.subtitle, tabularNums, styles.rate]}>{formatAccuracy(accuracy)}</Text>
            </View>
          );
        })}
        {Object.values(summary.byConfidence).reduce((n, tier) => n + tier.count, 0) < summary.baseCount && (
          <Text style={type.caption}>未记录把握度的作答不参与这项对比。</Text>
        )}
      </View>

      {highConfWrongCount > 0 && onInspectHighConfWrong ? (
        <Pressable accessibilityRole="button" onPress={onInspectHighConfWrong}
          style={({ pressed }) => [styles.review, pressed && styles.pressed]}>
          <BookmarkIcon color={palette.review} size={20} />
          <Text style={styles.reviewLabel}>有 {highConfWrongCount} 道题很有把握却答错了</Text>
          <ChevronIcon color={palette.review} size={16} direction="right" />
        </Pressable>
      ) : null}

      <TrailReview steps={steps} />

      <View style={styles.group}>
        <MarkedTitle>作答统计</MarkedTitle>
        <View style={styles.metrics}>
          {roles.map(([id, name]) => {
            const stat = summary.byRole[id];
            return (
              <View key={id} style={styles.metric}>
                <Text style={type.label}>{name}</Text>
                <Text style={[type.title, tabularNums]}>{formatAccuracy(stat.accuracy)}</Text>
                <Text style={type.caption}>{stat.count ? `答对 ${stat.correct}/${stat.count}` : '未作答'}</Text>
              </View>
            );
          })}
        </View>
        <View style={styles.metrics}>
          {metrics.map(([label, value]) => (
            <View key={label} style={styles.metric}>
              <Text style={[type.subtitle, tabularNums]}>{value}</Text>
              <Text style={type.caption}>{label}</Text>
            </View>
          ))}
        </View>
        <Text style={type.caption}>累计提示率 {formatAccuracy(summary.hintRate)}　改选率 {formatAccuracy(summary.optionChangeRate)}</Text>
      </View>
      <View style={styles.between}>
        <MarkedTitle>考点回顾</MarkedTitle>
        <Text style={type.caption}>主干答对 / 总数</Text>
      </View>
      <View style={styles.topics}>
        {summary.knowledgePoints.map((kp, idx) => {
          const interactive = Boolean(onInspectKnowledgePoint && kp.count);
          const content = (
            <View style={[styles.topic, idx > 0 && styles.divider]}>
              <View style={styles.row}>
                <TopicIcon id={kp.id} size={34} />
                <View style={styles.topicBody}>
                  <View style={styles.between}>
                    <Text style={type.subtitle}>{knowledgeShortNames[kp.id]}</Text>
                    <Text style={[type.label, tabularNums]}>
                      {kp.baseCount ? `${kp.baseCorrectCount}/${kp.baseCount}  ·  ${formatAccuracy(kp.baseAccuracy)}` : kp.count ? '暂无主干题' : '未作答'}
                    </Text>
                  </View>
                </View>
                {interactive ? <ChevronIcon color={palette.ink} direction="right" /> : null}
              </View>
              {kp.ratedCount > 0 ? (
                <Text style={type.caption}>
                  很有把握 {kp.highConfCount} 次（错 {kp.highConfWrongCount} 次）· 没把握但答对 {kp.lowConfCorrectCount} 次
                </Text>
              ) : null}
              {kp.followupTotalCount > 0 ? (
                <Text style={type.caption}>
                  追问答对　{kp.byRole.variant.count ? `变式 ${kp.byRole.variant.correct}/${kp.byRole.variant.count}　` : ''}
                  {kp.byRole.probe.count ? `探针 ${kp.byRole.probe.correct}/${kp.byRole.probe.count}` : ''}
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

      <GlassCard variant="model" style={styles.panel}>
        <Text accessibilityRole="header" style={type.title}>模型估计</Text>
        <Text style={styles.secondary}>
          {predictions.length
            ? '每个考点只显示最近一次选题时，系统估计你答对那道题的机会。'
            : '暂无预测记录。在线模型启用后，这里会显示各考点答题前的预测正确率。'}
        </Text>
        {predictions.map(prediction => (
          <View key={prediction.knowledge_point} style={styles.prediction}>
            <View style={styles.between}>
              <Text style={type.subtitle}>{knowledgeNames[prediction.knowledge_point]}</Text>
              <Text style={[type.subtitle, tabularNums, styles.modelProb]}>{formatAccuracy(prediction.predicted_prob)}</Text>
            </View>
            <Text style={type.label}>{formatReasonLabel(prediction.decision_reason)}</Text>
          </View>
        ))}
      </GlassCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', gap: space.xl, padding: space.xl },
  column: {
    padding: space.xl,
    paddingBottom: space.xxl,
    gap: space.xxl,
  },
  panel: {
    padding: space.lg,
    gap: space.md,
  },
  between: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  scores: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.md },
  scoreColumn: { gap: 4, minWidth: 106, maxWidth: '100%' },
  score: { ...type.display, ...tabularNums, fontSize: 49, lineHeight: 56, color: palette.primary, fontWeight: '900', letterSpacing: -1.9 },
  chart: { flex: 1, minWidth: 155 },
  group: { gap: space.md },
  confRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 34 },
  confLabel: { fontSize: 14, color: palette.ink, flexShrink: 1 },
  track: { flex: 1, height: 7, borderRadius: 4, marginHorizontal: 6, backgroundColor: palette.borderSubtle },
  value: { height: 7, borderRadius: 4, backgroundColor: palette.primary },
  knob: { position: 'absolute', right: -7, top: -4, width: 15, height: 15, backgroundColor: palette.canvas, borderWidth: 3, borderColor: palette.primary, borderRadius: 8 },
  fraction: { minWidth: 35, textAlign: 'right' },
  rate: { minWidth: 46, textAlign: 'right' },
  secondary: {
    color: palette.inkSecondary,
    fontSize: 14,
    lineHeight: 22,
  },
  metrics: {
    flexDirection: 'row',
    borderColor: palette.borderSubtle,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    paddingVertical: space.md,
    flexWrap: 'wrap',
    rowGap: space.sm,
  },
  metric: {
    flex: 1,
    minWidth: 78,
    alignItems: 'center',
    gap: 2,
  },
  review: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 54, padding: space.md,
    backgroundColor: palette.reviewContainer, borderRadius: radius.md,
  },
  reviewLabel: { ...type.label, fontSize: 14, color: palette.review, flex: 1 },
  topics: { marginTop: -18 },
  topic: {
    paddingVertical: space.lg,
    gap: space.sm,
  },
  divider: {
    borderColor: palette.borderSubtle,
    borderTopWidth: 1,
  },
  topicBody: {
    flex: 1,
    gap: space.sm,
  },
  prediction: {
    paddingTop: space.md,
    borderColor: palette.borderModel,
    borderTopWidth: 1,
    gap: space.sm,
  },
  modelProb: {
    color: palette.cerulean,
  },
  pressed: {
    opacity: 0.7,
  },
});
