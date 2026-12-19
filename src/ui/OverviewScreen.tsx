import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { knowledgeNames, summarizeAttempts, type KnowledgePoint } from '../learning';
import type { OnlineAttempt } from '../online';
import type { Attempt } from '../practice';
import { GlassButton, GlassCard, GlassProgressBar, NavPill, NoticeBanner, TopBar } from './components';
import { CheckIcon, ChevronIcon, CloseIcon, TopicIcon } from './Icons';
import { formatAccuracy, formatReasonLabel, knowledgeShortNames, palette, radius, space, tabularNums, type } from './tokens';

const roles = [
  ['base', '主干'],
  ['variant', '变式'],
  ['probe', '探针'],
] as const;

function AccuracyRing({ accuracy }: { accuracy: number | null }) {
  const circumference = 2 * Math.PI * 48;
  return (
    <View style={styles.ring}>
      <Svg width={110} height={110} viewBox="0 0 110 110" aria-hidden>
        <Circle cx={55} cy={55} r={48} stroke={palette.primaryContainer} fill="none" strokeWidth={9} />
        {accuracy ? (
          <Circle
            cx={55}
            cy={55}
            r={48}
            fill="none"
            stroke={palette.primary}
            strokeWidth={9}
            strokeLinecap="round"
            strokeDasharray={[circumference, circumference]}
            strokeDashoffset={circumference * (1 - accuracy)}
            transform="rotate(-90 55 55)"
          />
        ) : null}
      </Svg>
      <View style={styles.ringLabel}>
        <Text maxFontSizeMultiplier={1.1} style={styles.ringValue}>{formatAccuracy(accuracy)}</Text>
        <Text maxFontSizeMultiplier={1.1} style={type.caption}>主干正确率</Text>
      </View>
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
  const recent = summary.recentTimeline;
  const metrics = [
    [`近 ${Math.min(5, summary.count)} 题正确率`, formatAccuracy(summary.recentAccuracy)],
    ['平均耗时', summary.averageTimeMs === null ? '—' : `${(summary.averageTimeMs / 1000).toFixed(1)} 秒`],
    ['连对 / 最高', `${summary.currentStreak} / ${summary.bestStreak}`],
  ];

  return (
    <ScrollView contentContainerStyle={styles.column} showsVerticalScrollIndicator={false}>
      {onBack && backLabel ? <NavPill back label={backLabel} onPress={onBack} disabled={busy} /> : null}
      <TopBar title="学习概览" right={<Text style={type.label}>累计作答 {summary.count} 题</Text>} />

      {busy ? <NoticeBanner message="正在更新作答记录…" tone="info" /> : null}
      <NoticeBanner message={error} tone="error" />
      {error && onRetry ? <GlassButton label="重新加载" onPress={onRetry} variant="tonal" /> : null}

      <GlassCard style={styles.panel}>
        <View style={styles.between}>
          <Text accessibilityRole="header" style={type.title}>实际表现</Text>
          {summary.followupTotalCount > 0 ? <Text style={type.caption}>含 {summary.followupTotalCount} 道追问</Text> : null}
        </View>
        <View style={styles.scores}>
          <AccuracyRing accuracy={summary.baseAccuracy} />
          <View style={styles.breakdown}>
            <View style={styles.row}>
              <Text style={type.caption}>题型</Text>
              <Text style={[styles.fraction, type.caption]}>答对 / 总数</Text>
              <Text style={[styles.rate, type.caption]}>正确率</Text>
            </View>
            {roles.map(([id, name]) => {
              const stat = summary.byRole[id];
              return (
                <View key={id} style={styles.row}>
                  <Text style={type.label}>{name}</Text>
                  <Text style={[type.label, styles.fraction, tabularNums]}>{stat.correct} / {stat.count}</Text>
                  <Text style={[type.label, styles.rate, tabularNums, id === 'base' && styles.primary]}>
                    {formatAccuracy(stat.accuracy)}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
        {summary.count === 0 ? (
          <Text style={styles.secondary}>完成第一题后，就能在这里查看正确率、答题耗时和连对纪录。</Text>
        ) : (
          <>
            <View style={styles.metrics}>
              {metrics.map(([label, value]) => (
                <View key={label} style={styles.metric}>
                  <Text style={[type.subtitle, tabularNums]}>{value}</Text>
                  <Text style={type.caption}>{label}</Text>
                </View>
              ))}
            </View>
            <View style={styles.between}>
              <Text style={type.label}>最近 {recent.length} 题</Text>
              <Text style={type.caption}>累计提示率 {formatAccuracy(summary.hintRate)} · 改选率 {formatAccuracy(summary.optionChangeRate)}</Text>
            </View>
            <View style={styles.timeline} accessible accessibilityLabel={`从早到晚，${recent.map(ok => ok ? '对' : '错').join('，')}`}>
              {recent.map((ok, index) => (
                <View key={index} style={[styles.dot, { backgroundColor: ok ? palette.successContainer : palette.errorContainer }]}>
                  {ok ? <CheckIcon color={palette.success} size={14} /> : <CloseIcon color={palette.error} size={14} />}
                </View>
              ))}
            </View>
          </>
        )}
      </GlassCard>

      {highConfWrongCount > 0 && onInspectHighConfWrong ? (
        <Pressable
          accessibilityRole="button"
          onPress={onInspectHighConfWrong}
          style={({ pressed }) => [styles.review, pressed && styles.pressed]}
        >
          <Text style={styles.reviewLabel}>有 {highConfWrongCount} 道题很有把握却答错了</Text>
          <View style={styles.row}>
            <Text style={styles.reviewLabel}>值得复查</Text>
            <ChevronIcon color={palette.review} size={16} direction="right" />
          </View>
        </Pressable>
      ) : null}

      <View style={styles.between}>
        <Text accessibilityRole="header" style={type.title}>考点回顾</Text>
        <Text style={type.caption}>主干答对 / 总数</Text>
      </View>
      <GlassCard style={styles.topics}>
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
                  <GlassProgressBar
                    completed={Math.round((kp.baseAccuracy ?? 0) * 100)}
                    total={100}
                    label={`${kp.name}主干正确率`}
                  />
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
                  追问答对　变式 {kp.byRole.variant.correct}/{kp.byRole.variant.count}　探针 {kp.byRole.probe.correct}/{kp.byRole.probe.count}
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
      </GlassCard>

      <GlassCard variant="model" style={styles.panel}>
        <Text accessibilityRole="header" style={type.title}>模型估计</Text>
        <Text style={styles.secondary}>
          {predictions.length
            ? '每个考点只显示最近一次答题前的预测正确率，供系统选题时参考。'
            : '暂无预测记录。在线模型启用后，这里会显示各考点答题前的预测正确率。'}
        </Text>
        {predictions.map(prediction => (
          <View key={prediction.knowledge_point} style={styles.prediction}>
            <View style={styles.between}>
              <Text style={type.subtitle}>{knowledgeNames[prediction.knowledge_point]}</Text>
              <Text style={[type.subtitle, tabularNums, styles.modelProb]}>{formatAccuracy(prediction.predicted_prob)}</Text>
            </View>
            <GlassProgressBar
              completed={Math.round((prediction.predicted_prob ?? 0) * 100)}
              total={100}
              tone="cerulean"
              label={`${knowledgeNames[prediction.knowledge_point]}模型估计`}
            />
            <Text style={type.label}>{formatReasonLabel(prediction.decision_reason)}</Text>
          </View>
        ))}
      </GlassCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  column: {
    padding: space.xl,
    paddingBottom: space.xxl,
    gap: space.lg,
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
  scores: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: space.lg,
  },
  ring: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringLabel: {
    position: 'absolute',
    alignItems: 'center',
  },
  ringValue: {
    color: palette.primary,
    fontWeight: '800',
    fontSize: 25,
    ...tabularNums,
  },
  breakdown: {
    flex: 1,
    minWidth: 155,
    gap: space.sm,
  },
  fraction: {
    flex: 1,
    textAlign: 'center',
  },
  rate: {
    minWidth: 42,
    textAlign: 'right',
  },
  primary: {
    color: palette.primary,
  },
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
  timeline: {
    flexDirection: 'row',
    gap: 4,
    marginTop: -4,
  },
  dot: {
    flex: 1,
    maxWidth: 26,
    height: 24,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  review: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space.sm,
    minHeight: 50,
    padding: space.md,
    backgroundColor: palette.reviewContainer,
    borderColor: palette.reviewBorder,
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  reviewLabel: {
    ...type.label,
    color: palette.review,
  },
  topics: {
    paddingVertical: 0,
    gap: 0,
    paddingHorizontal: space.lg,
    marginTop: -6,
  },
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
