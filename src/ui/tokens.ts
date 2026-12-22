import { createContext } from 'react';
import { Platform, type TextStyle } from 'react-native';
import type { Mode } from '../online';
import type { Attempt } from '../practice';

export const APP_VERSION = '1.1.2';
export const ReduceMotion = createContext(true);

export const palette = {
  canvas: '#FEFAF2',
  ink: '#141B33',
  inkSecondary: '#39435B',
  inkMuted: '#59637A',
  primary: '#1E49E7',
  primaryDeep: '#112E9F',
  primaryContainer: '#E7EDFF',
  onPrimary: '#FFFFFF',
  accent: '#FFDA38',
  border: '#BBC0CE',
  borderSubtle: '#E1E3EB',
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
  review: '#963A12',
  reviewContainer: '#FFE6D4',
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
  collect_only: '采集模式',
  cold_start: '冷启动',
  model_active: '模型推荐',
};

export const reasonLabels: Record<string, string> = {
  collect_balanced: '均衡采集',
  cold_start_rule: '冷启动摸底',
  rule_wrong_streak_consolidate: '连错巩固护栏',
  rule_high_conf_wrong_consolidate: '高信心答错 · 基础巩固',
  rule_low_conf_correct_variant: '非高信心答对 · 变式核实',
  rule_high_conf_correct_probe: '高信心答对 · 反例探针',
  model_optimal_zone: '适中挑战区',
  model_relative_median: '相对中位匹配',
  model_consolidate: '基础巩固',
  model_advance: '进阶推进',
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
  return reasonLabels[reason] ?? reason;
}
