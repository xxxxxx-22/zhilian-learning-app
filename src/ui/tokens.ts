import { createContext } from 'react';
import { Platform, type TextStyle, type ViewStyle } from 'react-native';
import type { Mode } from '../online';
import type { Attempt } from '../practice';

export const APP_VERSION = '1.1.1';
export const ReduceMotion = createContext(true);

// Derived directly from assets/probability-glass.jpg (jade-mint + sky-cerulean dual optical lenses).
export const palette = {
  canvas: '#E2F2EF',
  canvasGradient: 'linear-gradient(155deg, #F3FBF9 0%, #E1F2EF 52%, #D9EAF6 100%)',

  // Translucent optical glass layers so the dual-lens ambient backdrop refracts through.
  surfaceGlass: 'rgba(255, 255, 255, 0.62)',
  surfaceGlassGradient: 'linear-gradient(150deg, rgba(255,255,255,0.84) 0%, rgba(242,251,249,0.54) 55%, rgba(232,246,252,0.58) 100%)',
  surfaceElevated: 'rgba(255, 255, 255, 0.78)',
  surfaceElevatedGradient: 'linear-gradient(160deg, rgba(255,255,255,0.92) 0%, rgba(247,252,251,0.72) 100%)',
  surfaceTonal: 'rgba(230, 245, 241, 0.58)',
  surfaceRecessed: 'rgba(224, 241, 238, 0.52)',
  surfaceModel: 'rgba(216, 237, 254, 0.78)',
  surfaceModelGradient: 'linear-gradient(152deg, rgba(238,248,255,0.92) 0%, rgba(206,232,253,0.72) 100%)',
  surfaceDock: 'rgba(248, 253, 252, 0.72)',
  surfaceDockGradient: 'linear-gradient(160deg, rgba(255,255,255,0.90) 0%, rgba(236,249,246,0.68) 100%)',
  surfaceOption: 'rgba(255, 255, 255, 0.68)',
  surfaceOptionSelected: 'rgba(216, 246, 236, 0.86)',

  // Directional specular rims (top-left key light matching probability-glass.jpg).
  glassRim: 'rgba(255, 255, 255, 0.86)',
  glassRimTop: 'rgba(255, 255, 255, 0.98)',
  glassRimOuter: 'rgba(14, 94, 75, 0.11)',
  border: 'rgba(18, 92, 82, 0.16)',
  borderSubtle: 'rgba(18, 92, 82, 0.09)',
  borderModel: 'rgba(20, 102, 160, 0.28)',

  // Tinted deep-teal inks (never flat gray; >= 4.5:1 on glass surfaces).
  ink: '#0B2429',
  inkSecondary: '#2F5259',
  inkMuted: '#4B6B72',

  // Primary optical jade lens.
  primary: '#086356',
  primaryDeep: '#054940',
  primaryBright: '#16967F',
  primaryGradient: 'linear-gradient(155deg, #179A83 0%, #0A6B5C 58%, #064E44 100%)',
  primaryTopRim: 'rgba(142, 242, 218, 0.92)',
  primaryContainer: 'rgba(210, 245, 233, 0.82)',
  primaryBorder: 'rgba(8, 99, 86, 0.24)',
  onPrimary: '#FFFFFF',

  // Secondary cerulean lens (model reference, variant follow-up, unsure tier).
  cerulean: '#125B8A',
  ceruleanBright: '#2E95CF',
  ceruleanGradient: 'linear-gradient(155deg, #3AA0D8 0%, #15669A 100%)',
  ceruleanContainer: 'rgba(222, 241, 253, 0.84)',
  ceruleanBorder: 'rgba(21, 102, 154, 0.24)',

  // Semantic optical tints.
  success: '#076852',
  successContainer: 'rgba(215, 246, 234, 0.86)',
  successBorder: 'rgba(12, 133, 104, 0.34)',

  error: '#9B2335',
  errorContainer: 'rgba(254, 232, 236, 0.88)',
  errorBorder: 'rgba(185, 58, 78, 0.32)',

  warning: '#824E00',
  warningBright: '#C98212',
  warningContainer: 'rgba(254, 244, 224, 0.88)',
  warningBorder: 'rgba(196, 134, 28, 0.34)',

  // High-confidence wrong ("值得复查") distinct warm-coral-amber lens.
  review: '#8C3B0C',
  reviewContainer: 'rgba(255, 236, 224, 0.92)',
  reviewBorder: 'rgba(194, 92, 34, 0.34)',

  // Probe follow-up lens (deep indigo-teal optical accent).
  probe: '#3B3F94',
  probeContainer: 'rgba(234, 235, 254, 0.88)',
  probeBorder: 'rgba(79, 84, 179, 0.30)',

  info: '#125B8A',
  infoContainer: 'rgba(222, 241, 253, 0.84)',
  infoBorder: 'rgba(21, 102, 154, 0.24)',

  focus: '#007A6B',
  disabledSurface: 'rgba(214, 233, 230, 0.72)',
  disabledBorder: 'rgba(18, 92, 82, 0.12)',

  ripplePrimary: 'rgba(255, 255, 255, 0.24)',
  rippleTonal: 'rgba(8, 99, 86, 0.12)',
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

// Concentric scale (outer = inner + padding, e.g. 28 shell = 20 inner + 8 pad).
export const radius = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 26,
  xxl: 30,
  pill: 999,
} as const;

export const touchMin = 48;
export const floatingNavClearance = 108;

export const webGlassBlur = (blurPx = 22, saturatePct = 175): ViewStyle =>
  Platform.OS === 'web'
    ? ({
        backdropFilter: `blur(${blurPx}px) saturate(${saturatePct}%)`,
        WebkitBackdropFilter: `blur(${blurPx}px) saturate(${saturatePct}%)`,
      } as ViewStyle)
    : {};

// Soft directional caustic shadows (never flat gray or zero-offset halos).
export const glassShadow: ViewStyle = Platform.select({
  android: {
    boxShadow: '0px 8px 24px rgba(10, 74, 66, 0.08), inset 0px 1px 0px rgba(255, 255, 255, 0.92)',
  },
  default: {
    boxShadow: '0px 10px 28px rgba(10, 74, 66, 0.09), 0px 2px 6px rgba(18, 91, 138, 0.05), inset 0px 1px 0px rgba(255, 255, 255, 0.95)',
  },
}) as ViewStyle;

export const elevatedShadow: ViewStyle = Platform.select({
  android: {
    boxShadow: '0px 12px 30px rgba(10, 74, 66, 0.11), inset 0px 1px 0px rgba(255, 255, 255, 0.95)',
  },
  default: {
    boxShadow: '0px 14px 34px rgba(10, 74, 66, 0.11), 0px 3px 10px rgba(18, 91, 138, 0.06), inset 0px 1px 0px rgba(255, 255, 255, 0.98)',
  },
}) as ViewStyle;

export const dockShadow: ViewStyle = Platform.select({
  android: {
    boxShadow: '0px 12px 28px rgba(6, 66, 58, 0.18), inset 0px 1px 0px rgba(255, 255, 255, 0.95)',
  },
  default: {
    boxShadow: '0px 14px 36px rgba(6, 66, 58, 0.16), 0px 4px 12px rgba(18, 91, 138, 0.08), inset 0px 1px 0px rgba(255, 255, 255, 0.98)',
  },
}) as ViewStyle;

export const primaryLensShadow: ViewStyle = Platform.select({
  android: {
    boxShadow: '0px 8px 20px rgba(6, 78, 68, 0.28), inset 0px 1px 0px rgba(154, 245, 224, 0.72)',
  },
  default: {
    boxShadow: '0px 10px 24px rgba(6, 78, 68, 0.26), 0px 2px 6px rgba(6, 78, 68, 0.16), inset 0px 1px 0px rgba(164, 248, 228, 0.78)',
  },
}) as ViewStyle;

export const tabularNums: TextStyle = {
  fontVariant: ['tabular-nums'],
};

const displayFont = Platform.select({
  web: '"PingFang SC", "SF Pro Display", "Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif',
  default: undefined,
});

export const type = {
  display: {
    color: palette.ink,
    fontFamily: displayFont,
    fontSize: 34,
    lineHeight: 42,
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
    fontSize: 19,
    lineHeight: 27,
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
  rule_low_conf_correct_variant: '非高信心答对 · 变式核实',
  rule_high_conf_correct_probe: '高信心答对 · 反例探针',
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
