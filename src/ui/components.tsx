import { useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {
  ReduceMotion,
  dockShadow,
  elevatedShadow,
  glassShadow,
  palette,
  radius,
  space,
  tabularNums,
  touchMin,
  type,
} from './tokens';

export function BrandLockup() {
  return (
    <View style={styles.brandLockup}>
      <View aria-hidden style={styles.brandMark}>
        <View style={[styles.brandRing, styles.brandRingLeft]} />
        <View style={[styles.brandRing, styles.brandRingRight]} />
      </View>
      <Text style={styles.brandText}>知练</Text>
    </View>
  );
}

type CardVariant = 'glass' | 'elevated' | 'model' | 'tonal';

export function GlassCard({
  variant = 'glass',
  style,
  children,
}: {
  variant?: CardVariant;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  return (
    <View
      style={[
        styles.cardBase,
        variant === 'glass' && styles.cardGlass,
        variant === 'elevated' && styles.cardElevated,
        variant === 'model' && styles.cardModel,
        variant === 'tonal' && styles.cardTonal,
        style,
      ]}
    >
      {children}
    </View>
  );
}

type ButtonVariant = 'filled' | 'tonal' | 'ghost';

export function GlassButton({
  label,
  onPress,
  disabled = false,
  variant = 'filled',
  compact = false,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: ButtonVariant;
  compact?: boolean;
  accessibilityLabel?: string;
}) {
  const reduceMotion = useContext(ReduceMotion);
  const scale = useRef(new Animated.Value(1)).current;
  const [focused, setFocused] = useState(false);

  function settle(toValue: number) {
    if (reduceMotion) {
      scale.setValue(1);
      return;
    }
    Animated.spring(scale, {
      toValue,
      speed: 36,
      bounciness: 4,
      isInteraction: false,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }

  const isFilled = variant === 'filled';
  const isTonal = variant === 'tonal';
  const isGhost = variant === 'ghost';

  return (
    <Animated.View style={[compact ? styles.buttonFrameCompact : styles.buttonFrame, { transform: [{ scale }] }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        disabled={disabled}
        onPress={onPress}
        onPressIn={() => settle(0.975)}
        onPressOut={() => settle(1)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        android_ripple={{ color: isFilled ? palette.ripplePrimary : palette.rippleTonal }}
        style={({ pressed }) => [
          styles.buttonBase,
          compact && styles.buttonCompact,
          isFilled && styles.buttonFilled,
          isTonal && styles.buttonTonal,
          isGhost && styles.buttonGhost,
          disabled && styles.buttonDisabled,
          pressed && !disabled && styles.pressed,
          focused && styles.focused,
        ]}
      >
        <Text
          numberOfLines={1}
          style={[
            styles.buttonLabel,
            compact && styles.buttonLabelCompact,
            isFilled && styles.buttonLabelFilled,
            (isTonal || isGhost) && styles.buttonLabelTonal,
            disabled && styles.buttonLabelDisabled,
          ]}
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

export function NavPill({
  label,
  onPress,
  disabled = false,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      android_ripple={{ color: palette.rippleTonal }}
      style={({ pressed }) => [
        styles.navPill,
        disabled && styles.navPillDisabled,
        pressed && !disabled && styles.pressed,
        focused && styles.focused,
      ]}
    >
      <Text numberOfLines={1} style={styles.navPillLabel}>
        {label}
      </Text>
    </Pressable>
  );
}

export function TopBar({
  left,
  right,
  title,
  subtitle,
}: {
  left: ReactNode;
  right?: ReactNode;
  title?: string;
  subtitle?: string;
}) {
  return (
    <View style={styles.topBar}>
      <View style={styles.topBarRow}>
        <View style={styles.topBarSide}>{left}</View>
        {right ? <View style={styles.topBarRight}>{right}</View> : null}
      </View>
      {title ? (
        <View style={styles.topBarTitleBlock}>
          <Text accessibilityRole="header" style={type.display}>
            {title}
          </Text>
          {subtitle ? <Text style={type.label}>{subtitle}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

export function GlassProgressBar({
  completed,
  total,
  label = '已完成题数',
}: {
  completed: number;
  total: number;
  label?: string;
}) {
  const reduceMotion = useContext(ReduceMotion);
  const ratio = total > 0 ? Math.max(0, Math.min(1, completed / total)) : 0;
  const progress = useRef(new Animated.Value(ratio)).current;

  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(ratio);
      return;
    }
    Animated.timing(progress, {
      toValue: ratio,
      duration: 240,
      isInteraction: false,
      useNativeDriver: false,
    }).start();
  }, [ratio, reduceMotion, progress]);

  const widthInterpolate = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={completed}
      style={styles.progressTrack}
    >
      <Animated.View style={[styles.progressFill, { width: widthInterpolate }]} />
    </View>
  );
}

export function TimerPill({ startedAt, responseTime }: { startedAt: number; responseTime?: number }) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (responseTime !== undefined) return;
    const update = () => setElapsedSeconds(Math.max(0, Math.floor((performance.now() - startedAt) / 1000)));
    update();
    const interval = setInterval(update, 250);
    return () => clearInterval(interval);
  }, [startedAt, responseTime]);

  const seconds = responseTime === undefined ? elapsedSeconds : Math.max(0, Math.floor(responseTime / 1000));
  const minutesDisplay = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secondsDisplay = String(seconds % 60).padStart(2, '0');
  const active = responseTime === undefined;

  return (
    <View style={[styles.timerPill, !active && styles.timerPillStopped]}>
      <View aria-hidden style={[styles.timerDot, !active && styles.timerDotStopped]} />
      <Text style={[styles.timerText, tabularNums]}>
        用时 {minutesDisplay}:{secondsDisplay}
      </Text>
    </View>
  );
}

type ChipTone = 'primary' | 'neutral' | 'info' | 'success' | 'warning' | 'error';

export function StatusChip({ label, tone = 'neutral' }: { label: string; tone?: ChipTone }) {
  return (
    <View style={[styles.chip, chipToneStyles[tone]]}>
      <Text numberOfLines={1} style={[styles.chipLabel, chipTextStyles[tone]]}>
        {label}
      </Text>
    </View>
  );
}

export function NoticeBanner({
  message,
  tone = 'error',
  title,
}: {
  message: string;
  tone?: 'error' | 'info' | 'warning';
  title?: string;
}) {
  if (!message) return null;
  const isError = tone === 'error';
  const isWarning = tone === 'warning';
  const badge = isError ? '!' : isWarning ? '提示' : '说明';

  return (
    <View
      accessibilityRole="alert"
      aria-live="polite"
      style={[
        styles.banner,
        isError && styles.bannerError,
        isWarning && styles.bannerWarning,
        !isError && !isWarning && styles.bannerInfo,
      ]}
    >
      <View style={styles.bannerHeader}>
        <View
          style={[
            styles.bannerBadge,
            isError && styles.bannerBadgeError,
            isWarning && styles.bannerBadgeWarning,
            !isError && !isWarning && styles.bannerBadgeInfo,
          ]}
        >
          <Text style={styles.bannerBadgeText}>{badge}</Text>
        </View>
        {title ? (
          <Text
            style={[
              styles.bannerTitle,
              isError && styles.bannerTitleError,
              isWarning && styles.bannerTitleWarning,
              !isError && !isWarning && styles.bannerTitleInfo,
            ]}
          >
            {title}
          </Text>
        ) : null}
      </View>
      <Text style={styles.bannerMessage}>{message}</Text>
    </View>
  );
}

export function AnimatedReveal({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const reduceMotion = useContext(ReduceMotion);
  const opacity = useRef(new Animated.Value(reduceMotion ? 1 : 0.4)).current;
  const translateY = useRef(new Animated.Value(reduceMotion ? 0 : 6)).current;

  useEffect(() => {
    if (reduceMotion) {
      opacity.setValue(1);
      translateY.setValue(0);
      return;
    }
    opacity.setValue(0.4);
    translateY.setValue(6);
    const anim = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        isInteraction: false,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 180,
        isInteraction: false,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [reduceMotion, opacity, translateY]);

  return <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>{children}</Animated.View>;
}

const chipToneStyles: Record<ChipTone, ViewStyle> = {
  primary: { backgroundColor: palette.primaryContainer, borderColor: '#BCEAD9' },
  neutral: { backgroundColor: palette.surfaceTonal, borderColor: palette.borderSubtle },
  info: { backgroundColor: palette.infoContainer, borderColor: palette.infoBorder },
  success: { backgroundColor: palette.successContainer, borderColor: palette.successBorder },
  warning: { backgroundColor: palette.warningContainer, borderColor: palette.warningBorder },
  error: { backgroundColor: palette.errorContainer, borderColor: palette.errorBorder },
};

const chipTextStyles: Record<ChipTone, { color: string }> = {
  primary: { color: palette.primary },
  neutral: { color: palette.inkSecondary },
  info: { color: palette.info },
  success: { color: palette.success },
  warning: { color: palette.warning },
  error: { color: palette.error },
};

const styles = StyleSheet.create({
  brandLockup: {
    minHeight: touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandMark: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: palette.primary,
    backgroundImage: palette.primaryGradient,
    borderWidth: 1,
    borderColor: '#FFFFFF99',
    boxShadow: '0px 4px 10px #125B532E',
  },
  brandRing: {
    position: 'absolute',
    width: 15,
    height: 15,
    top: 9.5,
    borderRadius: 8,
    borderWidth: 1.5,
  },
  brandRingLeft: {
    left: 6.5,
    borderColor: '#F5FFFC',
    backgroundColor: '#FFFFFF28',
  },
  brandRingRight: {
    left: 12.5,
    borderColor: '#C4F4E8',
    backgroundColor: '#9EF4E938',
  },
  brandText: {
    color: palette.ink,
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: 0.8,
  },

  cardBase: {
    borderRadius: radius.xl,
    padding: space.lg,
    gap: space.md,
    borderWidth: 1,
  },
  cardGlass: {
    backgroundColor: palette.surfaceGlass,
    backgroundImage: palette.surfaceGlassGradient,
    borderColor: palette.glassRim,
    borderTopColor: palette.glassRimTop,
    ...glassShadow,
  },
  cardElevated: {
    backgroundColor: palette.surfaceElevated,
    borderColor: palette.borderSubtle,
    borderTopColor: palette.glassRimTop,
    ...elevatedShadow,
  },
  cardModel: {
    backgroundColor: palette.surfaceModel,
    backgroundImage: palette.surfaceModelGradient,
    borderColor: palette.borderModel,
    borderTopColor: palette.glassRimTop,
    ...glassShadow,
  },
  cardTonal: {
    backgroundColor: palette.surfaceTonal,
    borderColor: palette.borderSubtle,
  },

  buttonFrame: {
    width: '100%',
    alignSelf: 'center',
  },
  buttonFrameCompact: {
    alignSelf: 'flex-start',
  },
  buttonBase: {
    minHeight: 52,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  buttonCompact: {
    minHeight: touchMin,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderRadius: radius.md,
  },
  buttonFilled: {
    backgroundColor: palette.primary,
    backgroundImage: palette.primaryGradient,
    borderColor: '#096154',
    borderTopColor: palette.primaryTopRim,
    ...dockShadow,
  },
  buttonTonal: {
    backgroundColor: '#F6FCFB',
    backgroundImage: 'linear-gradient(160deg, #FFFFFF, #E6F5F2)',
    borderColor: palette.glassRim,
    ...glassShadow,
  },
  buttonGhost: {
    backgroundColor: 'transparent',
    borderColor: palette.border,
  },
  buttonDisabled: {
    backgroundColor: palette.disabledSurface,
    backgroundImage: 'none',
    borderColor: palette.disabledBorder,
    borderTopColor: palette.disabledBorder,
    elevation: 0,
    boxShadow: 'none',
  },
  buttonLabel: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  buttonLabelCompact: {
    fontSize: 14,
    lineHeight: 20,
  },
  buttonLabelFilled: {
    color: palette.onPrimary,
  },
  buttonLabelTonal: {
    color: palette.primary,
  },
  buttonLabelDisabled: {
    color: palette.inkSecondary,
  },

  navPill: {
    minHeight: touchMin,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#EFF9F7',
    backgroundImage: 'linear-gradient(160deg, #FFFFFF, #E4F3F0)',
    borderWidth: 1,
    borderColor: palette.glassRim,
    overflow: 'hidden',
    ...glassShadow,
  },
  navPillDisabled: {
    opacity: 0.55,
  },
  navPillLabel: {
    color: palette.primary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },

  topBar: {
    gap: space.md,
  },
  topBarRow: {
    minHeight: touchMin,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  topBarSide: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    flexShrink: 1,
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  topBarTitleBlock: {
    gap: space.xs,
  },

  progressTrack: {
    height: 7,
    width: '100%',
    borderRadius: radius.pill,
    backgroundColor: '#D6E8E5',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.pill,
    backgroundColor: palette.primary,
    backgroundImage: 'linear-gradient(90deg, #16907C, #086356)',
  },

  timerPill: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: palette.primaryContainer,
    borderWidth: 1,
    borderColor: '#C2ECE0',
  },
  timerPillStopped: {
    backgroundColor: palette.surfaceTonal,
    borderColor: palette.borderSubtle,
  },
  timerDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: palette.primary,
  },
  timerDotStopped: {
    backgroundColor: palette.inkMuted,
  },
  timerText: {
    color: palette.primary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },

  chip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  chipLabel: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '700',
  },

  banner: {
    padding: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: 6,
  },
  bannerError: {
    backgroundColor: palette.errorContainer,
    borderColor: palette.errorBorder,
  },
  bannerWarning: {
    backgroundColor: palette.warningContainer,
    borderColor: palette.warningBorder,
  },
  bannerInfo: {
    backgroundColor: palette.infoContainer,
    borderColor: palette.infoBorder,
  },
  bannerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  bannerBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  bannerBadgeError: {
    backgroundColor: palette.error,
  },
  bannerBadgeWarning: {
    backgroundColor: palette.warning,
  },
  bannerBadgeInfo: {
    backgroundColor: palette.info,
  },
  bannerBadgeText: {
    color: palette.onPrimary,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '800',
  },
  bannerTitle: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
  bannerTitleError: {
    color: palette.error,
  },
  bannerTitleWarning: {
    color: palette.warning,
  },
  bannerTitleInfo: {
    color: palette.info,
  },
  bannerMessage: {
    color: palette.ink,
    fontSize: 14,
    lineHeight: 21,
  },

  pressed: {
    opacity: 0.88,
  },
  focused: {
    outlineColor: palette.focus,
    outlineWidth: 2,
    outlineOffset: 2,
    outlineStyle: 'solid',
  },
});
