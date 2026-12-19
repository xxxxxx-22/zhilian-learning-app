import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PracticeIcon, ProfileIcon, ReviewIcon, StatsIcon } from './Icons';
import { palette, radius, tabularNums } from './tokens';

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
            <View style={[styles.indicator, active && styles.indicatorActive]} />
          </Pressable>
        );
      })}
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
  tab: { flex: 1, minHeight: 60, alignItems: 'center', justifyContent: 'center', gap: 3 },
  indicator: { width: 36, height: 4, borderRadius: 3 },
  indicatorActive: { backgroundColor: palette.primary },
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
