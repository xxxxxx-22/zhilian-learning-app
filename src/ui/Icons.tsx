import { StyleSheet, View } from 'react-native';

export type IconProps = {
  color: string;
  size?: number;
  filled?: boolean;
};

// Unified ~1.8px geometric stroke icons (zero external SVG/native dependency).

export function PracticeIcon({ color, size = 22, filled = false }: IconProps) {
  const s = size / 22;
  return (
    <View aria-hidden style={[styles.frame, { width: size, height: size }]}>
      <View
        style={{
          position: 'absolute',
          left: 3 * s,
          top: 2.5 * s,
          width: 13.5 * s,
          height: 15.5 * s,
          borderRadius: 4 * s,
          borderWidth: 1.8 * s,
          borderColor: color,
          backgroundColor: filled ? color : 'transparent',
          opacity: filled ? 0.22 : 0.45,
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: 5.5 * s,
          top: 5 * s,
          width: 13.5 * s,
          height: 14.5 * s,
          borderRadius: 3.5 * s,
          borderWidth: 1.8 * s,
          borderColor: color,
          backgroundColor: filled ? color : 'transparent',
          justifyContent: 'center',
          gap: 2.4 * s,
          paddingHorizontal: 2.6 * s,
        }}
      >
        <View style={{ height: 1.8 * s, borderRadius: 1 * s, backgroundColor: filled ? '#FFFFFF' : color }} />
        <View style={{ width: 5.5 * s, height: 1.8 * s, borderRadius: 1 * s, backgroundColor: filled ? '#FFFFFF' : color }} />
      </View>
    </View>
  );
}

export function ReviewIcon({ color, size = 22, filled = false }: IconProps) {
  const s = size / 22;
  return (
    <View aria-hidden style={[styles.frame, { width: size, height: size }]}>
      <View
        style={{
          width: 15 * s,
          height: 17 * s,
          borderRadius: 4 * s,
          borderWidth: 1.8 * s,
          borderColor: color,
          backgroundColor: filled ? color : 'transparent',
          justifyContent: 'center',
          gap: 2.5 * s,
          paddingHorizontal: 3 * s,
        }}
      >
        <View style={{ height: 1.8 * s, borderRadius: 1 * s, backgroundColor: filled ? '#FFFFFF' : color }} />
        <View style={{ height: 1.8 * s, borderRadius: 1 * s, backgroundColor: filled ? '#FFFFFF' : color }} />
        <View style={{ width: 5.2 * s, height: 1.8 * s, borderRadius: 1 * s, backgroundColor: filled ? '#FFFFFF' : color }} />
      </View>
    </View>
  );
}

export function StatsIcon({ color, size = 22, filled = false }: IconProps) {
  const s = size / 22;
  return (
    <View
      aria-hidden
      style={[
        styles.frame,
        { width: size, height: size, flexDirection: 'row', alignItems: 'flex-end', gap: 2.6 * s, paddingBottom: 3.2 * s },
      ]}
    >
      {[7.5, 14.5, 10.8].map((h, idx) => (
        <View
          key={idx}
          style={{
            width: 3.5 * s,
            height: h * s,
            borderRadius: 1.6 * s,
            borderWidth: filled ? 0 : 1.7 * s,
            borderColor: color,
            backgroundColor: filled ? color : 'transparent',
          }}
        />
      ))}
    </View>
  );
}

export function ProfileIcon({ color, size = 22, filled = false }: IconProps) {
  const s = size / 22;
  return (
    <View aria-hidden style={[styles.frame, { width: size, height: size }]}>
      <View
        style={{
          width: 6.8 * s,
          height: 6.8 * s,
          borderRadius: 3.4 * s,
          borderWidth: 1.8 * s,
          borderColor: color,
          backgroundColor: filled ? color : 'transparent',
        }}
      />
      <View
        style={{
          marginTop: 2.2 * s,
          width: 13.8 * s,
          height: 7 * s,
          borderTopLeftRadius: 7 * s,
          borderTopRightRadius: 7 * s,
          borderBottomLeftRadius: 3 * s,
          borderBottomRightRadius: 3 * s,
          borderWidth: 1.8 * s,
          borderColor: color,
          backgroundColor: filled ? color : 'transparent',
        }}
      />
    </View>
  );
}

export function BookmarkIcon({ color, size = 18, filled = false }: IconProps) {
  const s = size / 20;
  return (
    <View aria-hidden style={[styles.frame, { width: size, height: size }]}>
      <View
        style={{
          width: 12 * s,
          height: 15.5 * s,
          borderTopLeftRadius: 3 * s,
          borderTopRightRadius: 3 * s,
          borderBottomLeftRadius: 4 * s,
          borderBottomRightRadius: 4 * s,
          borderWidth: 1.8 * s,
          borderColor: color,
          backgroundColor: filled ? color : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View style={{ width: 3.6 * s, height: 3.6 * s, borderRadius: 2 * s, backgroundColor: filled ? '#FFFFFF' : color }} />
      </View>
    </View>
  );
}

export function FormulaIcon({ color, size = 20 }: IconProps) {
  const s = size / 22;
  return (
    <View aria-hidden style={[styles.frame, { width: size, height: size }]}>
      <View
        style={{
          width: 16 * s,
          height: 16 * s,
          borderRadius: 4.5 * s,
          borderWidth: 1.8 * s,
          borderColor: color,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 2.4 * s,
        }}
      >
        <View style={{ flexDirection: 'row', gap: 2.5 * s }}>
          <View style={{ width: 3.8 * s, height: 3.8 * s, borderRadius: 1 * s, backgroundColor: color }} />
          <View style={{ width: 3.8 * s, height: 3.8 * s, borderRadius: 2 * s, borderWidth: 1.5 * s, borderColor: color }} />
        </View>
        <View style={{ width: 10 * s, height: 1.8 * s, borderRadius: 1 * s, backgroundColor: color }} />
      </View>
    </View>
  );
}

export function ChevronIcon({
  color,
  size = 16,
  direction = 'left',
}: IconProps & { direction?: 'left' | 'right' | 'up' | 'down' }) {
  const s = size / 16;
  const rotate =
    direction === 'left' ? '45deg' : direction === 'right' ? '-135deg' : direction === 'up' ? '135deg' : '-45deg';
  return (
    <View aria-hidden style={[styles.frame, { width: size, height: size }]}>
      <View
        style={{
          width: 6.5 * s,
          height: 6.5 * s,
          borderLeftWidth: 1.9 * s,
          borderBottomWidth: 1.9 * s,
          borderColor: color,
          transform: [
            { translateX: direction === 'left' ? 1.2 * s : direction === 'right' ? -1.2 * s : 0 },
            { translateY: direction === 'up' ? 1.2 * s : direction === 'down' ? -1.2 * s : 0 },
            { rotate },
          ],
        }}
      />
    </View>
  );
}

export function CheckIcon({ color, size = 16 }: IconProps) {
  const s = size / 16;
  return (
    <View aria-hidden style={[styles.frame, { width: size, height: size }]}>
      <View
        style={{
          width: 9.5 * s,
          height: 5.2 * s,
          borderLeftWidth: 2 * s,
          borderBottomWidth: 2 * s,
          borderColor: color,
          transform: [{ rotate: '-45deg' }, { translateY: -1 * s }],
        }}
      />
    </View>
  );
}

export function CloseIcon({ color, size = 16 }: IconProps) {
  const s = size / 16;
  return (
    <View aria-hidden style={[styles.frame, { width: size, height: size }]}>
      <View style={{ position: 'absolute', width: 10.5 * s, height: 2 * s, borderRadius: 1 * s, backgroundColor: color, transform: [{ rotate: '45deg' }] }} />
      <View style={{ position: 'absolute', width: 10.5 * s, height: 2 * s, borderRadius: 1 * s, backgroundColor: color, transform: [{ rotate: '-45deg' }] }} />
    </View>
  );
}

export function AlertIcon({ color, size = 16 }: IconProps) {
  const s = size / 16;
  return (
    <View aria-hidden style={[styles.frame, { width: size, height: size }]}>
      <View
        style={{
          width: 14 * s,
          height: 14 * s,
          borderRadius: 7 * s,
          borderWidth: 1.7 * s,
          borderColor: color,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 1.6 * s,
        }}
      >
        <View style={{ width: 1.8 * s, height: 4.8 * s, borderRadius: 1 * s, backgroundColor: color }} />
        <View style={{ width: 1.8 * s, height: 1.8 * s, borderRadius: 1 * s, backgroundColor: color }} />
      </View>
    </View>
  );
}

// 3-bar optical confidence meter (1 = 猜测, 2 = 不确定, 3 = 有把握).
export function ConfidenceBarsIcon({ color, level, size = 18 }: IconProps & { level: 1 | 2 | 3 }) {
  const s = size / 18;
  return (
    <View
      aria-hidden
      style={[
        styles.frame,
        { width: size, height: size, flexDirection: 'row', alignItems: 'flex-end', gap: 2.4 * s, paddingBottom: 2.5 * s },
      ]}
    >
      {[5.5, 9.2, 13].map((h, idx) => {
        const active = idx < level;
        return (
          <View
            key={idx}
            style={{
              width: 3.4 * s,
              height: h * s,
              borderRadius: 1.7 * s,
              backgroundColor: color,
              opacity: active ? 1 : 0.24,
            }}
          />
        );
      })}
    </View>
  );
}

// Overlapping lens icon used for variant / probe follow-up capsules.
export function LensPairIcon({ color, size = 15 }: IconProps) {
  const s = size / 16;
  return (
    <View aria-hidden style={[styles.frame, { width: size, height: size }]}>
      <View
        style={{
          position: 'absolute',
          left: 1.5 * s,
          width: 8.5 * s,
          height: 8.5 * s,
          borderRadius: 4.5 * s,
          borderWidth: 1.6 * s,
          borderColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          right: 1.5 * s,
          width: 8.5 * s,
          height: 8.5 * s,
          borderRadius: 4.5 * s,
          borderWidth: 1.6 * s,
          borderColor: color,
          opacity: 0.65,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
