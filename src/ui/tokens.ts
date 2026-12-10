import { createContext } from 'react';
import { Platform, type TextStyle } from 'react-native';
import type { Mode } from '../online';
import type { Attempt } from '../practice';

export const ReduceMotion = createContext(true);

export const palette = {
  canvas: '#E7F1F0',
  canvasGradient:
    'radial-gradient(ellipse farthest-corner at 12% 0%, #CBECE4 0%, transparent 72%), linear-gradient(150deg, #F6FCFB 14%, #E7F1F0 60%, #DFECF6 100%)',
  surfaceGlass: '#F7FCFBEE',
  surfaceGlassGradient: 'linear-gradient(155deg, #FFFFFFF7, #EDF7F5E3)',
  surfaceElevated: '#FFFFFF',
  surfaceTonal: '#ECF6F4',
  surfaceModel: '#EDF5FC',
  surfaceModelGradient: 'linear-gradient(150deg, #F8FCFFFA, #E6F1FBE8)',
  surfaceDock: '#F4FBF9F2',
  surfaceDockGradient: 'linear-gradient(155deg, #FFFFFFFA, #E4F3F0F0)',

  glassRim: '#FFFFFF',
  glassRimTop: '#FFFFFF',
  border: '#C9DFDC',
  borderSubtle: '#DDECE9',
  borderModel: '#C9DFF0',

  ink: '#0F292E',
  inkSecondary: '#415E65',
  inkMuted: '#5C777E',

  primary: '#086356',
  primaryHover: '#065046',
  primaryGradient: 'linear-gradient(160deg, #12806E, #065248)',
  primaryTopRim: '#4DB5A0',
  primaryContainer: '#D9F4EB',
  onPrimary: '#FFFFFF',

  success: '#086A54',
  successContainer: '#DCF6EC',
  successBorder: '#7CC7B3',

  error: '#9E2A3B',
  errorContainer: '#FDECEF',
  errorBorder: '#E5A3AD',

  warning: '#8A5600',
  warningContainer: '#FEF5E4',
  warningBorder: '#E8C584',

  info: '#145C8A',
  infoContainer: '#E3F1FB',
  infoBorder: '#A9CEE8',

  focus: '#00796B',
  disabledSurface: '#DCEBE9',
  disabledBorder: '#CFDFDD',

  ripplePrimary: '#FFFFFF33',
  rippleTonal: '#0863561F',
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const touchMin = 48;

export const tabularNums: TextStyle = {
  fontVariant: ['tabular-nums'],
};

export const type = {
  display: {
    color: palette.ink,
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '800',
    letterSpacing: -0.4,
  } satisfies TextStyle,
  headline: {
    color: palette.ink,
    fontSize: 25,
    lineHeight: 33,
    fontWeight: '800',
    letterSpacing: -0.2,
  } satisfies TextStyle,
  title: {
    color: palette.ink,
    fontSize: 19,
    lineHeight: 28,
    fontWeight: '700',
  } satisfies TextStyle,
  subtitle: {
    color: palette.ink,
    fontSize: 16,
    lineHeight: 23,
    fontWeight: '700',
  } satisfies TextStyle,
  body: {
    color: palette.ink,
    fontSize: 15,
    lineHeight: 24,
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
    lineHeight: 18,
    fontWeight: '500',
  } satisfies TextStyle,
} as const;

export const glassShadow = Platform.select({
  android: { elevation: 2 },
  default: { boxShadow: '0px 10px 26px #15494114' },
});

export const elevatedShadow = Platform.select({
  android: { elevation: 3 },
  default: { boxShadow: '0px 12px 28px #15494118' },
});

export const dockShadow = Platform.select({
  android: { elevation: 6 },
  default: { boxShadow: '0px 8px 22px #194F4920' },
});

export const modeLabels: Record<Mode, string> = {
  collect_only: '采集模式',
  cold_start: '冷启动',
  model_active: '模型推荐',
};

export const reasonLabels: Record<string, string> = {
  collect_balanced: '均衡采集',
  cold_start_rule: '冷启动摸底',
  rule_wrong_streak_consolidate: '连错巩固护栏',
  model_optimal_zone: '适中挑战区',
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
