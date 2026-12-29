import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Rect, Text as Label } from 'react-native-svg';
import { confidenceLabels, type TrailStep } from '../learning';
import type { ItemRole } from '../practice';
import { AnimatedReveal, MarkedTitle } from './components';
import { ChevronIcon } from './Icons';
import { knowledgeShortNames, palette, space, tabularNums, touchMin, type } from './tokens';

const perLine = 12;

function Node({ x, y, correct, current, branch }: {
  x: number; y: number; correct?: boolean; current?: boolean; branch?: boolean;
}) {
  const color = correct === false ? palette.error : branch ? palette.branch : palette.primary;
  return (
    <G x={x} y={y}>
      {current && <Circle r={11} fill={correct !== undefined ? palette.accent : branch ? palette.reviewContainer : palette.primaryContainer} />}
      {correct === undefined ? (
        <Circle r={current ? 7.5 : 5} fill={palette.canvas} stroke={current ? color : palette.border}
          strokeWidth={current ? 2.8 : 1.6} strokeDasharray={current ? undefined : '3 2'} />
      ) : (
        <>
          <Circle r={branch ? 7 : 8} fill={color} />
          <Path d={correct ? 'M-3.3 0l2.2 2.2 4.6-4.6' : 'M-2.6-2.6l5.2 5.2m0-5.2-5.2 5.2'}
            stroke="white" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      )}
    </G>
  );
}

export function PracticeTrail({ steps, total, next, compact = false, selected, onSelect }: {
  steps: TrailStep[];
  total: number;
  next?: ItemRole | null;
  compact?: boolean;
  selected?: number;
  onSelect?: (index: number) => void;
}) {
  const [width, setWidth] = useState(340);
  const pendingBranch = next === 'variant' || next === 'probe';
  const index = Math.min(total - 1, steps.length - (pendingBranch || !next ? 1 : 0));
  const rows = Math.ceil(total / perLine);
  const windowStart = Math.max(0, Math.min(index - 8, total - perLine));
  const branches = steps.filter(step => step.followup).length;
  const missed = steps.filter(step => !step.base.is_correct).length;
  const label = `主干已答 ${steps.length} 题，答错 ${missed} 题，已答追问 ${branches} 题${pendingBranch ? '，即将追问' : ''}`;
  return (
    <View onLayout={event => setWidth(event.nativeEvent.layout.width)}
      accessible accessibilityRole="progressbar" accessibilityLabel={label}
      aria-valuemin={0} aria-valuemax={total} aria-valuenow={steps.length}>
      {Array.from({ length: compact ? 1 : rows }, (_, line) => {
        const start = compact ? windowStart : line * perLine;
        const count = Math.min(perLine, total - start);
        const hasBranch = steps.slice(start, start + count).some(s => s.followup) ||
          (pendingBranch && start <= index && index < start + count);
        const height = compact ? (hasBranch ? 50 : 28) : (hasBranch ? 80 : 55);
        const gap = (width - 28) / Math.max(1, count - 1);
        const points = Array.from({ length: count }, (_, i) => ({
          x: 14 + i * gap,
          y: compact ? 14 : 21 + 5 * Math.cos(i * 0.89),
          id: start + i,
        }));
        return (
          <Svg key={start} width="100%" height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden>
            {!compact && Array.from({ length: Math.floor(height / 10) }, (_, i) => (
              <Path key={i} d={`M3 ${i * 10 + 4}h${width - 6}`} stroke="#DCE6FA" strokeWidth={1.6}
                strokeLinecap="round" strokeDasharray="0.2 10" />
            ))}
            {points.slice(1).map(({ x, y, id }, i) => {
              const last = points[i];
              const solid = id < steps.length || (id === steps.length && next === 'base');
              return <Path key={id} d={`M${last.x} ${last.y}L${x} ${y}`} stroke={solid ? palette.primary : palette.border}
                strokeWidth={solid ? 3 : 1.6} strokeDasharray={solid ? undefined : '4 4'} />;
            })}
            {points.map(({ x, y, id }) => {
              const step = steps[id];
              const pending = pendingBranch && id === index;
              const branchY = compact ? 38 : 65;
              const dx = Math.min(11, gap / 2);
              return (
                <G key={id}>
                  {(step?.followup || pending) && (
                    <>
                      <Path d={compact ? `M${x} ${y}l6 24` : `M${x} ${y}q${dx} 2 ${dx} 10V47q0 8 -6 9l-5 9`}
                        stroke={palette.branch} strokeWidth={1.8} fill="none" />
                      <Node x={x + (compact ? 6 : 0)} y={branchY} branch current={pending} correct={step?.followup?.is_correct} />
                    </>
                  )}
                  <Node x={x} y={y} correct={step?.base.is_correct}
                    current={id === selected || (next === 'base' && index === id)} />
                  {!compact && (
                    <Label x={x} y={y + 22} textAnchor="middle" fontSize={11} fontWeight="600"
                      fill={step || index === id ? palette.ink : palette.inkMuted}>{String(id + 1)}</Label>
                  )}
                  {onSelect && (
                    <Rect x={x - Math.min(gap, touchMin) / 2} y={0} width={Math.min(gap, touchMin)}
                      height={height} fill="transparent" onPress={() => onSelect(id)} />
                  )}
                </G>
              );
            })}
          </Svg>
        );
      })}
    </View>
  );
}

export function TrailReview({ steps }: { steps: TrailStep[] }) {
  const [selection, setSelection] = useState<number | null>(null);
  const index = Math.min(selection ?? steps.length - 1, steps.length - 1);
  const step = steps[index];
  if (!step) return null;
  const { base, followup } = step;
  return (
    <View style={styles.review}>
      <View style={[styles.row, { flexWrap: 'wrap' }]}>
        <MarkedTitle>答题足迹</MarkedTitle>
        <Text style={type.caption}>最近一轮 · 点按节点回看</Text>
      </View>
      <PracticeTrail steps={steps} total={steps.length} selected={index} onSelect={setSelection} />
      <View style={[styles.row, styles.control]}>
        <Pressable accessibilityRole="button" accessibilityLabel="上一道主干题" disabled={index === 0}
          onPress={() => setSelection(index - 1)} style={({ pressed }) => [styles.arrow, pressed && styles.pressed]}>
          <ChevronIcon color={index === 0 ? palette.border : palette.primary} size={19} />
        </Pressable>
        <AnimatedReveal key={index} style={styles.detail}>
          <Text aria-live="polite" style={[type.subtitle, tabularNums, styles.text]}>
            第 {index + 1} 题 · {knowledgeShortNames[base.knowledge_point]} · {base.is_correct ? '答对' : '答错'}
          </Text>
          <Text style={[type.label, styles.text]}>
            {base.confidence ? confidenceLabels[base.confidence] : '未记录把握度'} · {(base.response_time_ms / 1000).toFixed(1)} 秒
            {followup && (
              <Text style={{ color: palette.review }}>
                {' · '}{followup.item_role === 'variant' ? '变式' : '探针'}{followup.is_correct ? '答对' : '答错'}
              </Text>
            )}
          </Text>
        </AnimatedReveal>
        <Pressable accessibilityRole="button" accessibilityLabel="下一道主干题" disabled={index === steps.length - 1}
          onPress={() => setSelection(index + 1)} style={({ pressed }) => [styles.arrow, pressed && styles.pressed]}>
          <ChevronIcon direction="right" color={index === steps.length - 1 ? palette.border : palette.primary} size={19} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  review: { gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  control: { borderRadius: 14, backgroundColor: palette.primaryContainer, paddingVertical: space.sm },
  arrow: { width: touchMin, minHeight: touchMin, justifyContent: 'center', alignItems: 'center' },
  pressed: { opacity: 0.6 },
  detail: { flex: 1, alignItems: 'center', gap: 3 },
  text: { textAlign: 'center' },
});
