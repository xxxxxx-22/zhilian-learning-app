import { createContext } from 'react';
import { Platform, type TextStyle } from 'react-native';
import { expo } from '../../app.json';
import type { Mode } from '../online';
import type { Attempt } from '../practice';

export const APP_NAME = expo.name;
export const APP_VERSION = expo.version;
export const ReduceMotion = createContext(true);

export const palette = {
  canvas: '#FFFDF9',
  ink: '#0A1839',
  inkSecondary: '#304163',
  inkMuted: '#55647E',
  primary: '#154AE7',
  primaryDeep: '#1038BA',
  primaryContainer: '#E9EFFF',
  onPrimary: '#FFFFFF',
  accent: '#FFDA38',
  border: '#ADB9CC',
  borderSubtle: '#DCE2EC',
  branch: '#B45309',
  surfaceOption: '#FFFFFF',
  surfaceOptionSelected: '#E5EBFF',
  surfaceModel: '#EEF5FF',
  borderModel: '#B5CDEF',
  cerulean: '#145890',
  success: '#067353',
  successContainer: '#E2F8ED',
  successBorder: '#86CDB4',
  error: '#B22840',
  errorContainer: '#FFF0F0',
  errorBorder: '#F0A9B0',
  warning: '#754800',
  warningBright: '#F5BA19',
  warningContainer: '#FFF2BF',
  warningBorder: '#EBCE70',
  review: '#A2380B',
  reviewContainer: '#FFF0DF',
  reviewBorder: '#F3AD82',
  probe: '#553699',
  probeContainer: '#EDE7FF',
  info: '#154D96',
  infoContainer: '#E1EDFF',
  focus: '#1547DE',
  disabledSurface: '#EBECF0',
  disabledBorder: '#CFD3DE',
  ripplePrimary: 'rgba(255,255,255,0.24)',
  rippleTonal: 'rgba(30,73,231,0.12)',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;
export const radius = { xs: 8, sm: 12, md: 16, lg: 18, xl: 22, pill: 999 } as const;
export const touchMin = 48;

export const tabularNums: TextStyle = {
  fontVariant: ['tabular-nums'],
};

const displayFont = Platform.select({
  web: '"Microsoft YaHei UI", "PingFang SC", "Noto Sans SC", sans-serif',
  default: undefined,
});

export const type = {
  display: {
    color: palette.ink,
    fontFamily: displayFont,
    fontSize: 30,
    lineHeight: 40,
    fontWeight: '800',
    letterSpacing: -0.6,
  } satisfies TextStyle,
  headline: {
    color: palette.ink,
    fontFamily: displayFont,
    fontSize: 26,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: -0.4,
  } satisfies TextStyle,
  title: {
    color: palette.ink,
    fontFamily: displayFont,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '700',
    letterSpacing: -0.2,
  } satisfies TextStyle,
  subtitle: {
    color: palette.ink,
    fontSize: 16,
    lineHeight: 23,
    fontWeight: '700',
  } satisfies TextStyle,
  body: {
    color: palette.ink,
    fontSize: 16,
    lineHeight: 25,
    fontWeight: '400',
  } satisfies TextStyle,
  label: {
    color: palette.inkSecondary,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
  } satisfies TextStyle,
  caption: {
    color: palette.inkMuted,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
  } satisfies TextStyle,
} as const;

export const modeLabels: Record<Mode, string> = {
  collect_only: '均衡练习',
  cold_start: '基础摸底',
  model_active: '模型已启用',
};

const reasonLabels: Record<string, string> = {
  collect_balanced: '这轮会轮流练习不同考点和难度，让每一类题都有机会练到。',
  cold_start_rule: '先从基础题开始，看看你对各个考点的熟悉程度。',
  rule_wrong_streak_consolidate: '这个考点连续几次没答对，先用基础题把思路理顺。',
  rule_high_conf_wrong_consolidate: '上次很有把握却答错了，这次用同一考点的基础题再试一次。',
  rule_low_conf_correct_variant: '上一题答对了，但把握不高。换个问法，看看能否用上同一条思路。',
  rule_high_conf_correct_probe: '上一题答对了，也很有把握。改变条件，看看原来的结论还成立吗？',
  model_optimal_zone: '根据之前的表现，这道题预计有些挑战，也有较大机会答对。',
  model_relative_median: '按预计答对的机会排序，这道题在剩下可选的题里处于中间位置。',
  model_consolidate: '这组题可能有些难，先选一道相对容易上手的题。',
  model_advance: '这组题预计你大多能答对，优先挑一道更有挑战的题。',
  session_complete: '本轮已完成',
  no_candidates: '暂无候选题',
};

export const knowledgeShortNames: Record<Attempt['knowledge_point'], string> = {
  classical_prob: '古典概型',
  conditional_prob: '条件概率',
  independence: '独立与互斥',
  expectation_variance: '期望与方差',
};

export function formatAccuracy(accuracy: number | null): string {
  return accuracy === null ? '—' : `${Math.round(accuracy * 100)}%`;
}

export function formatReasonLabel(reason: string): string {
  return reasonLabels[reason] ?? '系统根据本轮的练习安排选出了这道题。';
}
