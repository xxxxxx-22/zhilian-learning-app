import { useContext, useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { PracticeIcon, ProfileIcon, ReviewIcon, StatsIcon } from './Icons';
import { ReduceMotion, dockShadow, palette, radius, tabularNums, webGlassBlur } from './tokens';

export type MainTab = 'home' | 'review' | 'overview' | 'profile';

const items: { id: MainTab; label: string; Icon: typeof PracticeIcon }[] = [
  { id: 'home', label: '练习', Icon: PracticeIcon },
  { id: 'review', label: '错题本', Icon: ReviewIcon },
  { id: 'overview', label: '概览', Icon: StatsIcon },
  { id: 'profile', label: '我的', Icon: ProfileIcon },
];

const DOCK_PAD = 6;

export function BottomNav({
  activeTab,
  onSelect,
  pendingMistakesCount = 0,
  disabled = false,
}: {
  activeTab: MainTab;
  onSelect: (tab: MainTab) => void;
  pendingMistakesCount?: number;
  disabled?: boolean;
}) {
  const reduceMotion = useContext(ReduceMotion);
  const [innerWidth, setInnerWidth] = useState(0);
  const activeIndex = Math.max(0, items.findIndex(item => item.id === activeTab));
  const translateX = useRef(new Animated.Value(0)).current;
  const tabWidth = innerWidth > 0 ? innerWidth / items.length : 0;
  const badgeText = pendingMistakesCount > 99 ? '99+' : String(pendingMistakesCount);

  useEffect(() => {
    if (tabWidth <= 0) return;
    const target = activeIndex * tabWidth;
    if (reduceMotion) {
      translateX.setValue(target);
      return;
    }
    Animated.spring(translateX, {
      toValue: target,
      speed: 26,
      bounciness: 5,
      isInteraction: false,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [activeIndex, tabWidth, reduceMotion, translateX]);

  return (
    <View style={styles.wrap}>
      <View
        accessibilityRole="tablist"
        style={styles.bar}
        onLayout={event => {
          const next = Math.max(0, event.nativeEvent.layout.width - DOCK_PAD * 2 - 2);
          if (Math.abs(next - innerWidth) > 0.5) {
            setInnerWidth(next);
            translateX.setValue((next / items.length) * activeIndex);
          }
        }}
      >
        {tabWidth > 0 ? (
          <Animated.View
            aria-hidden
            style={[
              styles.thumb,
              { width: tabWidth, transform: [{ translateX }] },
            ]}
          />
        ) : null}

        {items.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          const color = active ? palette.primary : palette.inkSecondary;
          const showBadge = id === 'review' && pendingMistakesCount > 0;

          return (
            <Pressable
              key={id}
              accessibilityRole="tab"
              accessibilityLabel={showBadge ? `${label}，${pendingMistakesCount} 题待攻克` : label}
              aria-selected={active}
              disabled={disabled}
              onPress={() => onSelect(id)}
              android_ripple={{ color: palette.rippleTonal, borderless: true }}
              style={({ pressed }) => [styles.tab, pressed && !disabled && styles.pressed]}
            >
              <View style={styles.iconWrap}>
                <Icon color={color} size={21} filled={active} />
                {showBadge ? (
                  <View style={styles.badge}>
                    <Text style={[styles.badgeText, tabularNums]}>{badgeText}</Text>
                  </View>
                ) : null}
              </View>
              <Text numberOfLines={1} style={[styles.label, active && styles.labelActive]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 12,
    alignItems: 'center',
    pointerEvents: 'box-none',
  },
  bar: {
    width: '100%',
    maxWidth: 460,
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    padding: DOCK_PAD,
    borderRadius: radius.pill,
    backgroundColor: palette.surfaceDock,
    backgroundImage: palette.surfaceDockGradient,
    borderWidth: 1,
    borderColor: palette.glassRim,
    borderTopColor: palette.glassRimTop,
    ...webGlassBlur(26, 190),
    ...dockShadow,
  },
  thumb: {
    position: 'absolute',
    left: DOCK_PAD,
    top: DOCK_PAD,
    bottom: DOCK_PAD,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.86)',
    backgroundImage: 'linear-gradient(160deg, rgba(255,255,255,0.98), rgba(214,245,235,0.74))',
    borderWidth: 1,
    borderColor: palette.glassRimTop,
    boxShadow: '0px 4px 12px rgba(8, 99, 86, 0.12), inset 0px 1px 0px rgba(255, 255, 255, 1)',
  },
  tab: {
    flex: 1,
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    borderRadius: radius.pill,
    zIndex: 1,
  },
  iconWrap: {
    width: 34,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    borderRadius: radius.pill,
    backgroundColor: palette.error,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  badgeText: {
    color: palette.onPrimary,
    fontSize: 10,
    lineHeight: 12,
    fontWeight: '800',
  },
  label: {
    color: palette.inkSecondary,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '600',
  },
  labelActive: {
    color: palette.primary,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.84,
  },
});
