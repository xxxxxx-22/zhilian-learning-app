import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PracticeIcon, ProfileIcon, ReviewIcon, StatsIcon } from './Icons';
import { dockShadow, palette, radius, space, tabularNums } from './tokens';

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
    <View style={styles.wrap}>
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
              <View style={[styles.pill, active && styles.pillActive]}>
                <Icon color={color} size={22} filled={active} />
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
    paddingHorizontal: space.md,
    paddingTop: space.xs,
    paddingBottom: space.sm,
  },
  bar: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 640,
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: space.sm,
    paddingVertical: 6,
    borderRadius: radius.xl,
    backgroundColor: palette.surfaceDock,
    backgroundImage: palette.surfaceDockGradient,
    borderWidth: 1,
    borderColor: palette.glassRim,
    ...dockShadow,
  },
  tab: {
    flex: 1,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: radius.lg,
  },
  pill: {
    width: 56,
    height: 30,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillActive: {
    backgroundColor: palette.primaryContainer,
  },
  badge: {
    position: 'absolute',
    top: 1,
    right: 6,
    minWidth: 18,
    height: 18,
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
    lineHeight: 13,
    fontWeight: '800',
  },
  label: {
    color: palette.inkSecondary,
    fontSize: 12,
    lineHeight: 16,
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
