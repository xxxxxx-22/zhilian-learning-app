import { useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { AlertIcon, ChevronIcon } from './Icons';
import {
  ReduceMotion,
  elevatedShadow,
  glassShadow,
  palette,
  primaryLensShadow,
  radius,
  space,
  tabularNums,
  touchMin,
  type,
  webGlassBlur,
} from './tokens';

const fluidEase = Easing.bezier(0.16, 1, 0.3, 1);

// Living static dual-lens optical mesh behind every translucent glass plane.
export function AmbientCanvas() {
  return (
    <View aria-hidden style={styles.ambientRoot}>
      <View style={styles.ambientOrbMint} />
      <View style={styles.ambientOrbCerulean} />
      <View style={styles.ambientOrbCaustic} />
    </View>
  );
}

// Authored fluid display heading inspired by Liquid Type (motionin.design).
export function LiquidHeading({
  text,
  style,
}: {
  text: string;
  style?: StyleProp<TextStyle>;
}) {
  const reduceMotion = useContext(ReduceMotion);
  const chars = Array.from(text);
  const animatePerChar = !reduceMotion && chars.length <= 10;
  const progress = useRef(chars.map(() => new Animated.Value(1))).current;

  useEffect(() => {
    if (!animatePerChar) {
      progress.forEach(v => v.setValue(1));
      return;
    }
    const anims = progress.slice(0, chars.length).map((val, idx) => {
      val.setValue(0);
      return Animated.timing(val, {
        toValue: 1,
        duration: 460,
        delay: idx * 32,
        easing: fluidEase,
        isInteraction: false,
        useNativeDriver: Platform.OS !== 'web',
      });
    });
    const run = Animated.parallel(anims);
    run.start();
    return () => run.stop();
  }, [animatePerChar, chars.length, progress, text]);

  if (!animatePerChar || progress.length !== chars.length) {
    return (
      <Text accessibilityRole="header" style={[type.display, style]}>
        {text}
      </Text>
    );
  }

  return (
    <View accessibilityRole="header" accessibilityLabel={text} style={styles.liquidRow}>
      {chars.map((char, idx) => {
        const p = progress[idx];
        return (
          <Animated.Text
            key={`${char}-${idx}`}
            aria-hidden
            style={[
              type.display,
              style,
              {
                opacity: p.interpolate({ inputRange: [0, 1], outputRange: [0.68, 1] }),
                transform: [
                  { translateY: p.interpolate({ inputRange: [0, 1], outputRange: [7, 0] }) },
                  { scaleX: p.interpolate({ inputRange: [0, 0.55, 1], outputRange: [0.88, 1.03, 1] }) },
                  { scaleY: p.interpolate({ inputRange: [0, 0.55, 1], outputRange: [1.14, 0.98, 1] }) },
                ],
              },
            ]}
          >
            {char}
          </Animated.Text>
        );
      })}
    </View>
  );
}

export function BrandLockup() {
  return (
    <View style={styles.brandLockup}>
      <View aria-hidden style={styles.brandMark}>
        <View style={styles.brandSheen} />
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
  icon,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: ButtonVariant;
  compact?: boolean;
  icon?: ReactNode;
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
      speed: 42,
      bounciness: 3,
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
        {icon}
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
  back = false,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  back?: boolean;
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
        back && styles.navPillBack,
        disabled && styles.navPillDisabled,
        pressed && !disabled && styles.pressed,
        focused && styles.focused,
      ]}
    >
      {back ? <ChevronIcon color={palette.primary} size={15} direction="left" /> : null}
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
  liquid = false,
}: {
  left: ReactNode;
  right?: ReactNode;
  title?: string;
  subtitle?: string;
  liquid?: boolean;
}) {
  return (
    <View style={styles.topBar}>
      <View style={styles.topBarRow}>
        <View style={styles.topBarSide}>{left}</View>
        {right ? <View style={styles.topBarRight}>{right}</View> : null}
      </View>
      {title ? (
        <View style={styles.topBarTitleBlock}>
          {liquid ? (
            <LiquidHeading text={title} />
          ) : (
            <Text accessibilityRole="header" style={type.display}>
              {title}
            </Text>
          )}
          {subtitle ? <Text style={styles.topBarSubtitle}>{subtitle}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

export function GlassProgressBar({
  completed,
  total,
  label = '已完成题数',
  tone = 'primary',
}: {
  completed: number;
  total: number;
  label?: string;
  tone?: 'primary' | 'cerulean' | 'probe';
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
      duration: 280,
      easing: fluidEase,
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
      <Animated.View
        style={[
          styles.progressFill,
          tone === 'cerulean' && styles.progressFillCerulean,
          tone === 'probe' && styles.progressFillProbe,
          { width: widthInterpolate },
        ]}
      />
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
      <Text style={[styles.timerText, !active && styles.timerTextStopped, tabularNums]}>
        {minutesDisplay}:{secondsDisplay}
      </Text>
    </View>
  );
}

export type ChipTone = 'primary' | 'neutral' | 'info' | 'success' | 'warning' | 'error' | 'review' | 'probe';

export function StatusChip({
  label,
  tone = 'neutral',
  icon,
}: {
  label: string;
  tone?: ChipTone;
  icon?: ReactNode;
}) {
  return (
    <View style={[styles.chip, chipToneStyles[tone]]}>
      {icon}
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
  const iconColor = isError ? palette.error : isWarning ? palette.warning : palette.info;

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
      <View style={styles.bannerIconWrap}>
        <AlertIcon color={iconColor} size={17} />
      </View>
      <View style={styles.bannerCopy}>
        {title ? <Text style={[styles.bannerTitle, { color: iconColor }]}>{title}</Text> : null}
        <Text style={styles.bannerMessage}>{message}</Text>
      </View>
    </View>
  );
}

export function AnimatedReveal({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const reduceMotion = useContext(ReduceMotion);
  const opacity = useRef(new Animated.Value(reduceMotion ? 1 : 0.72)).current;
  const translateY = useRef(new Animated.Value(reduceMotion ? 0 : 6)).current;

  useEffect(() => {
    if (reduceMotion) {
      opacity.setValue(1);
      translateY.setValue(0);
      return;
    }
    opacity.setValue(0.72);
    translateY.setValue(6);
    const anim = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 210,
        easing: fluidEase,
        isInteraction: false,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 240,
        easing: fluidEase,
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
  primary: { backgroundColor: palette.primaryContainer, borderColor: palette.primaryBorder },
  neutral: { backgroundColor: 'rgba(255, 255, 255, 0.62)', borderColor: palette.borderSubtle },
  info: { backgroundColor: palette.infoContainer, borderColor: palette.infoBorder },
  success: { backgroundColor: palette.successContainer, borderColor: palette.successBorder },
  warning: { backgroundColor: palette.warningContainer, borderColor: palette.warningBorder },
  error: { backgroundColor: palette.errorContainer, borderColor: palette.errorBorder },
  review: { backgroundColor: palette.reviewContainer, borderColor: palette.reviewBorder },
  probe: { backgroundColor: palette.probeContainer, borderColor: palette.probeBorder },
};

const chipTextStyles: Record<ChipTone, { color: string }> = {
  primary: { color: palette.primary },
  neutral: { color: palette.inkSecondary },
  info: { color: palette.info },
  success: { color: palette.success },
  warning: { color: palette.warning },
  error: { color: palette.error },
  review: { color: palette.review },
  probe: { color: palette.probe },
};

const styles = StyleSheet.create({
  ambientRoot: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    overflow: 'hidden',
    backgroundColor: palette.canvas,
    backgroundImage: palette.canvasGradient,
    pointerEvents: 'none',
  },
  ambientOrbMint: {
    position: 'absolute',
    top: -120,
    left: -90,
    width: 420,
    height: 420,
    borderRadius: 210,
    backgroundImage: 'radial-gradient(circle, rgba(114, 226, 195, 0.56) 0%, rgba(114, 226, 195, 0.18) 46%, transparent 72%)',
  },
  ambientOrbCerulean: {
    position: 'absolute',
    top: 110,
    right: -130,
    width: 460,
    height: 460,
    borderRadius: 230,
    backgroundImage: 'radial-gradient(circle, rgba(108, 199, 242, 0.50) 0%, rgba(108, 199, 242, 0.15) 48%, transparent 72%)',
  },
  ambientOrbCaustic: {
    position: 'absolute',
    bottom: -140,
    left: 40,
    width: 480,
    height: 380,
    borderRadius: 240,
    backgroundImage: 'radial-gradient(circle, rgba(138, 232, 212, 0.44) 0%, rgba(188, 236, 250, 0.16) 50%, transparent 74%)',
  },

  liquidRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
  },

  brandLockup: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandMark: {
    width: 36,
    height: 36,
    borderRadius: 13,
    backgroundColor: palette.primary,
    backgroundImage: palette.primaryGradient,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.65)',
    overflow: 'hidden',
    boxShadow: '0px 6px 14px rgba(8, 99, 86, 0.24), inset 0px 1px 0px rgba(176, 252, 232, 0.85)',
  },
  brandSheen: {
    position: 'absolute',
    top: -10,
    left: -8,
    width: 34,
    height: 22,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  brandRing: {
    position: 'absolute',
    width: 14.5,
    height: 14.5,
    top: 9.5,
    borderRadius: 8,
    borderWidth: 1.5,
  },
  brandRingLeft: {
    left: 6.5,
    borderColor: '#F5FFFC',
    backgroundColor: 'rgba(255, 255, 255, 0.20)',
  },
  brandRingRight: {
    left: 13,
    borderColor: '#AEE8FF',
    backgroundColor: 'rgba(134, 224, 255, 0.26)',
  },
  brandText: {
    color: palette.ink,
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: 0.4,
  },

  cardBase: {
    borderRadius: radius.xxl,
    padding: space.xl,
    gap: space.md,
    borderWidth: 1,
  },
  cardGlass: {
    backgroundColor: palette.surfaceGlass,
    backgroundImage: palette.surfaceGlassGradient,
    borderColor: palette.glassRim,
    borderTopColor: palette.glassRimTop,
    ...webGlassBlur(22, 175),
    ...glassShadow,
  },
  cardElevated: {
    backgroundColor: palette.surfaceElevated,
    backgroundImage: palette.surfaceElevatedGradient,
    borderColor: palette.glassRim,
    borderTopColor: palette.glassRimTop,
    ...webGlassBlur(24, 180),
    ...elevatedShadow,
  },
  cardModel: {
    backgroundColor: palette.surfaceModel,
    backgroundImage: palette.surfaceModelGradient,
    borderColor: palette.borderModel,
    borderTopColor: palette.glassRimTop,
    ...webGlassBlur(22, 170),
    ...glassShadow,
  },
  cardTonal: {
    backgroundColor: palette.surfaceTonal,
    borderColor: palette.borderSubtle,
    ...webGlassBlur(16, 150),
  },

  buttonFrame: {
    width: '100%',
    alignSelf: 'center',
  },
  buttonFrameCompact: {
    alignSelf: 'flex-start',
  },
  buttonBase: {
    minHeight: 54,
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    overflow: 'hidden',
  },
  buttonCompact: {
    minHeight: touchMin,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderRadius: radius.pill,
  },
  buttonFilled: {
    backgroundColor: palette.primary,
    backgroundImage: palette.primaryGradient,
    borderColor: 'rgba(6, 78, 68, 0.72)',
    borderTopColor: palette.primaryTopRim,
    ...primaryLensShadow,
  },
  buttonTonal: {
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    backgroundImage: 'linear-gradient(160deg, rgba(255,255,255,0.92), rgba(226,246,241,0.72))',
    borderColor: palette.glassRim,
    borderTopColor: palette.glassRimTop,
    ...webGlassBlur(18, 165),
    ...glassShadow,
  },
  buttonGhost: {
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
    borderColor: palette.border,
  },
  buttonDisabled: {
    backgroundColor: palette.disabledSurface,
    backgroundImage: 'none',
    borderColor: palette.disabledBorder,
    borderTopColor: palette.disabledBorder,
    boxShadow: 'none',
  },
  buttonLabel: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    letterSpacing: 0.1,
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
    color: palette.inkMuted,
  },

  navPill: {
    minHeight: touchMin,
    paddingHorizontal: 15,
    borderRadius: radius.pill,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.68)',
    backgroundImage: 'linear-gradient(160deg, rgba(255,255,255,0.92), rgba(232,247,244,0.68))',
    borderWidth: 1,
    borderColor: palette.glassRim,
    borderTopColor: palette.glassRimTop,
    overflow: 'hidden',
    ...webGlassBlur(18, 170),
    ...glassShadow,
  },
  navPillBack: {
    paddingLeft: 11,
    paddingRight: 15,
  },
  navPillDisabled: {
    opacity: 0.5,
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
    gap: 4,
    marginTop: 2,
  },
  topBarSubtitle: {
    color: palette.inkSecondary,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },

  progressTrack: {
    height: 7,
    width: '100%',
    borderRadius: radius.pill,
    backgroundColor: 'rgba(12, 84, 74, 0.11)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.pill,
    backgroundColor: palette.primary,
    backgroundImage: 'linear-gradient(90deg, #27B398 0%, #086356 100%)',
  },
  progressFillCerulean: {
    backgroundColor: palette.cerulean,
    backgroundImage: 'linear-gradient(90deg, #4AB2E8 0%, #125B8A 100%)',
  },
  progressFillProbe: {
    backgroundColor: palette.probe,
    backgroundImage: 'linear-gradient(90deg, #6E74D6 0%, #3B3F94 100%)',
  },

  timerPill: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.66)',
    borderWidth: 1,
    borderColor: palette.glassRim,
    ...webGlassBlur(16, 160),
    ...glassShadow,
  },
  timerPillStopped: {
    backgroundColor: 'rgba(232, 245, 242, 0.56)',
    borderColor: palette.borderSubtle,
    boxShadow: 'none',
  },
  timerDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: palette.primaryBright,
  },
  timerDotStopped: {
    backgroundColor: palette.inkMuted,
  },
  timerText: {
    color: palette.ink,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  timerTextStopped: {
    color: palette.inkSecondary,
  },

  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  chipLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
  },

  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: 10,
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
  bannerIconWrap: {
    paddingTop: 2,
  },
  bannerCopy: {
    flex: 1,
    gap: 2,
  },
  bannerTitle: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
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
