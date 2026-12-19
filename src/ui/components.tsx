import { useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { AlertIcon, ArrowIcon, TimerIcon } from './Icons';
import { ReduceMotion, palette, radius, space, tabularNums, touchMin, type } from './tokens';

const fluidEase = Easing.bezier(0.16, 1, 0.3, 1);

export function BrandLockup() {
  return (
    <View style={styles.brand}>
      <View aria-hidden style={styles.die}>
        {[0, 1, 2, 3, 4].map(i => (
          <View key={i} style={[styles.dot, { left: [7, 21, 14, 7, 21][i], top: [7, 7, 14, 21, 21][i] }]} />
        ))}
      </View>
      <Text style={styles.wordmark}>知练</Text>
    </View>
  );
}

export function GlassCard({ variant, style, children }: {
  variant?: 'model';
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  return <View style={[styles.panel, variant === 'model' && styles.model, style]}>{children}</View>;
}

export function GlassButton({
  label, onPress, disabled = false, variant = 'filled', compact = false, icon, accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'filled' | 'tonal' | 'ghost';
  compact?: boolean;
  icon?: ReactNode;
  accessibilityLabel?: string;
}) {
  const filled = variant === 'filled';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      onPress={onPress}
      android_ripple={{ color: filled ? palette.ripplePrimary : palette.rippleTonal }}
      style={({ pressed }) => [
        styles.button,
        compact && styles.compact,
        filled && styles.primaryButton,
        variant === 'tonal' && styles.tonal,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}
    >
      <Text style={[
        styles.buttonLabel,
        compact && styles.smallLabel,
        filled && styles.white,
        disabled && styles.muted,
      ]}>{label}</Text>
      {icon}
    </Pressable>
  );
}

export function NavPill({ label, onPress, disabled, back, accessibilityLabel }: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  back?: boolean;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.nav, (pressed || disabled) && styles.pressed]}
    >
      {back && <ArrowIcon color={palette.ink} direction="left" size={21} />}
      <Text style={type.subtitle}>{label}</Text>
    </Pressable>
  );
}

export function TopBar({ left, right, title }: { left?: ReactNode; right?: ReactNode; title?: string }) {
  return (
    <View style={styles.topBar}>
      {left ?? (
        <View style={styles.heading}>
          <View style={styles.mark} />
          <Text accessibilityRole="header" style={type.display}>{title}</Text>
        </View>
      )}
      {right && <View style={styles.topRight}>{right}</View>}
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
  tone?: 'primary' | 'cerulean';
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
          { width: widthInterpolate, backgroundColor: palette[tone] },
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

  return (
    <View style={styles.timer}>
      <TimerIcon color={palette.ink} size={21} />
      <Text style={[styles.clock, tabularNums]}>{minutesDisplay}:{secondsDisplay}</Text>
    </View>
  );
}

const chipColors = {
  primary: [palette.primaryContainer, palette.primary],
  neutral: [palette.disabledSurface, palette.inkSecondary],
  info: [palette.infoContainer, palette.info],
  success: [palette.successContainer, palette.success],
  warning: [palette.warningContainer, palette.warning],
  error: [palette.errorContainer, palette.error],
  review: [palette.reviewContainer, palette.review],
  probe: [palette.probeContainer, palette.probe],
};

export function StatusChip({ label, tone = 'neutral' }: { label: string; tone?: keyof typeof chipColors }) {
  const [backgroundColor, color] = chipColors[tone];
  return (
    <View style={[styles.chip, { backgroundColor }]}>
      <Text style={[type.caption, { color, fontWeight: '700' }]}>{label}</Text>
    </View>
  );
}

export function NoticeBanner({ message, tone = 'error' }: {
  message: string;
  tone?: 'error' | 'info' | 'warning';
}) {
  if (!message) return null;
  const [backgroundColor, color] = chipColors[tone];
  return (
    <View accessibilityRole="alert" aria-live="polite" style={[styles.banner, { backgroundColor }]}>
      <AlertIcon color={color} size={18} />
      <Text style={[type.label, { color, flex: 1 }]}>{message}</Text>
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

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  die: {
    width: 34, height: 36, borderRadius: 10,
    backgroundColor: palette.primary, borderBottomColor: palette.primaryDeep, borderBottomWidth: 3,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: palette.onPrimary, position: 'absolute' },
  wordmark: { ...type.display, fontSize: 26, lineHeight: 36, fontWeight: '900', letterSpacing: 1 },
  panel: { borderRadius: radius.md, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surfaceOption },
  model: { backgroundColor: palette.surfaceModel, borderColor: palette.borderModel },
  button: {
    minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    borderRadius: radius.sm, gap: 12, paddingVertical: 10, paddingHorizontal: space.lg,
  },
  compact: { minHeight: touchMin, paddingHorizontal: 14, gap: 6 },
  primaryButton: { backgroundColor: palette.primary, borderBottomWidth: 4, borderBottomColor: palette.primaryDeep },
  tonal: { backgroundColor: palette.primaryContainer },
  disabled: { backgroundColor: palette.disabledSurface, borderBottomWidth: 0 },
  pressed: { opacity: 0.76 },
  buttonLabel: { ...type.title, fontWeight: '800', flexShrink: 1, color: palette.primary, textAlign: 'center' },
  smallLabel: { fontSize: 15, lineHeight: 22 },
  white: { color: palette.onPrimary },
  muted: { color: palette.inkMuted },
  nav: {
    alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', minHeight: touchMin, minWidth: touchMin,
    gap: 7, justifyContent: 'center',
  },
  topBar: { minHeight: touchMin, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  topRight: { flexShrink: 1, alignItems: 'flex-end' },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mark: { width: 6, height: 28, borderRadius: 3, backgroundColor: palette.accent },
  timer: { flexDirection: 'row', gap: 7, alignItems: 'center' },
  clock: { ...type.subtitle, fontSize: 19, lineHeight: 26 },
  progressTrack: { height: 7, backgroundColor: '#E3E4EB', borderRadius: 5, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 5 },
  chip: { paddingVertical: 4, paddingHorizontal: 8, borderRadius: radius.xs },
  banner: { flexDirection: 'row', gap: 8, padding: 12, alignItems: 'center', borderRadius: radius.sm },
});
