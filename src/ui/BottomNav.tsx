import { useContext, useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { PracticeIcon, ProfileIcon, ReviewIcon, StatsIcon } from './Icons';
import { ReduceMotion, palette, radius, tabularNums } from './tokens';

export type MainTab = 'home' | 'review' | 'overview' | 'profile';

const items: { id: MainTab; label: string; Icon: typeof PracticeIcon }[] = [
  { id: 'home', label: '练习', Icon: PracticeIcon },
  { id: 'review', label: '错题本', Icon: ReviewIcon },
  { id: 'overview', label: '概览', Icon: StatsIcon },
  { id: 'profile', label: '我的', Icon: ProfileIcon },
];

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
  const badgeText = pendingMistakesCount > 99 ? '99+' : String(pendingMistakesCount);
  const reduceMotion = useContext(ReduceMotion);
  const index = items.findIndex(item => item.id === activeTab);
  const position = useRef(new Animated.Value(index)).current;
  useEffect(() => {
    if (reduceMotion) return position.setValue(index);
    const slide = Animated.timing(position, {
      toValue: index,
      duration: 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    slide.start();
    return () => slide.stop();
  }, [index, position, reduceMotion]);

  return (
    <View accessibilityRole="tablist" style={styles.bar}>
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
              <Icon color={color} size={24} />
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
      <Animated.View pointerEvents="none" style={[styles.indicator, {
        left: position.interpolate({ inputRange: [0, 3], outputRange: ['0%', '75%'] }),
      }]}>
        <View style={styles.underline} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    paddingTop: 6,
    paddingBottom: 5,
    borderTopColor: palette.border,
    borderTopWidth: 1,
    backgroundColor: palette.surfaceOption,
  },
  tab: { flex: 1, minHeight: 58, alignItems: 'center', justifyContent: 'center', gap: 3, paddingBottom: 7 },
  indicator: { position: 'absolute', bottom: 8, width: '25%', alignItems: 'center' },
  underline: { width: 36, height: 4, borderRadius: 3, backgroundColor: palette.primary },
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
    fontSize: 12,
    lineHeight: 17,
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
