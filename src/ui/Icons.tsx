import { StyleSheet, View } from 'react-native';

export type IconProps = {
  color: string;
  size?: number;
  filled?: boolean;
};

export function PracticeIcon({ color, size = 22, filled = false }: IconProps) {
  const s = size / 22;
  return (
    <View aria-hidden style={[styles.frame, { width: size, height: size }]}>
      <View
        style={{
          position: 'absolute',
          left: 3 * s,
          top: 2.5 * s,
          width: 14 * s,
          height: 16 * s,
          borderRadius: 3.5 * s,
          borderWidth: 2 * s,
          borderColor: color,
          backgroundColor: filled ? color : 'transparent',
          opacity: filled ? 0.2 : 0.65,
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: 5.5 * s,
          top: 5 * s,
          width: 13.5 * s,
          height: 14.5 * s,
          borderRadius: 3 * s,
          borderWidth: 2 * s,
          borderColor: color,
          backgroundColor: filled ? color : 'transparent',
        }}
      >
        <View
          style={{
            marginTop: 3.5 * s,
            marginHorizontal: 2.5 * s,
            height: 2 * s,
            borderRadius: 1 * s,
            backgroundColor: filled ? '#FFFFFF' : color,
          }}
        />
        <View
          style={{
            marginTop: 2.2 * s,
            marginLeft: 2.5 * s,
            width: 5 * s,
            height: 2 * s,
            borderRadius: 1 * s,
            backgroundColor: filled ? '#FFFFFF' : color,
          }}
        />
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
          borderRadius: 3.5 * s,
          borderWidth: 2 * s,
          borderColor: color,
          backgroundColor: filled ? color : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 2.5 * s,
        }}
      >
        <View
          style={{
            width: 8 * s,
            height: 2 * s,
            borderRadius: 1 * s,
            backgroundColor: filled ? '#FFFFFF' : color,
          }}
        />
        <View
          style={{
            width: 8 * s,
            height: 2 * s,
            borderRadius: 1 * s,
            backgroundColor: filled ? '#FFFFFF' : color,
          }}
        />
        <View
          style={{
            width: 5 * s,
            height: 2 * s,
            alignSelf: 'flex-start',
            marginLeft: 1.5 * s,
            borderRadius: 1 * s,
            backgroundColor: filled ? '#FFFFFF' : color,
          }}
        />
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
        {
          width: size,
          height: size,
          flexDirection: 'row',
          alignItems: 'flex-end',
          justifyContent: 'center',
          gap: 2.5 * s,
          paddingBottom: 3 * s,
        },
      ]}
    >
      <View
        style={{
          width: 3.6 * s,
          height: 7 * s,
          borderRadius: 1.5 * s,
          borderWidth: filled ? 0 : 1.8 * s,
          borderColor: color,
          backgroundColor: filled ? color : 'transparent',
        }}
      />
      <View
        style={{
          width: 3.6 * s,
          height: 14 * s,
          borderRadius: 1.5 * s,
          borderWidth: filled ? 0 : 1.8 * s,
          borderColor: color,
          backgroundColor: filled ? color : 'transparent',
        }}
      />
      <View
        style={{
          width: 3.6 * s,
          height: 10.5 * s,
          borderRadius: 1.5 * s,
          borderWidth: filled ? 0 : 1.8 * s,
          borderColor: color,
          backgroundColor: filled ? color : 'transparent',
        }}
      />
    </View>
  );
}

export function ProfileIcon({ color, size = 22, filled = false }: IconProps) {
  const s = size / 22;
  return (
    <View aria-hidden style={[styles.frame, { width: size, height: size, alignItems: 'center' }]}>
      <View
        style={{
          marginTop: 2.5 * s,
          width: 7 * s,
          height: 7 * s,
          borderRadius: 3.5 * s,
          borderWidth: 2 * s,
          borderColor: color,
          backgroundColor: filled ? color : 'transparent',
        }}
      />
      <View
        style={{
          marginTop: 2 * s,
          width: 14 * s,
          height: 7.5 * s,
          borderTopLeftRadius: 7 * s,
          borderTopRightRadius: 7 * s,
          borderBottomLeftRadius: 3 * s,
          borderBottomRightRadius: 3 * s,
          borderWidth: 2 * s,
          borderColor: color,
          backgroundColor: filled ? color : 'transparent',
        }}
      />
    </View>
  );
}

export function BookmarkIcon({ color, size = 20, filled = false }: IconProps) {
  const s = size / 20;
  return (
    <View aria-hidden style={[styles.frame, { width: size, height: size }]}>
      <View
        style={{
          width: 12 * s,
          height: 15 * s,
          borderRadius: 3 * s,
          borderWidth: 2 * s,
          borderColor: color,
          backgroundColor: filled ? color : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            width: 4 * s,
            height: 4 * s,
            borderRadius: 2 * s,
            backgroundColor: filled ? '#FFFFFF' : color,
          }}
        />
      </View>
    </View>
  );
}

export function FormulaIcon({ color, size = 22 }: IconProps) {
  const s = size / 22;
  return (
    <View aria-hidden style={[styles.frame, { width: size, height: size }]}>
      <View
        style={{
          width: 16 * s,
          height: 16 * s,
          borderRadius: 4 * s,
          borderWidth: 2 * s,
          borderColor: color,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 2.5 * s,
        }}
      >
        <View style={{ flexDirection: 'row', gap: 2.5 * s }}>
          <View style={{ width: 4 * s, height: 4 * s, borderRadius: 1 * s, backgroundColor: color }} />
          <View style={{ width: 4 * s, height: 4 * s, borderRadius: 2 * s, borderWidth: 1.5 * s, borderColor: color }} />
        </View>
        <View style={{ width: 10.5 * s, height: 2 * s, borderRadius: 1 * s, backgroundColor: color }} />
      </View>
    </View>
  );
}

export function CheckIcon({ color, size = 16 }: IconProps) {
  const s = size / 16;
  return (
    <View aria-hidden style={[styles.frame, { width: size, height: size }]}>
      <View
        style={{
          width: 10 * s,
          height: 5.5 * s,
          borderLeftWidth: 2.2 * s,
          borderBottomWidth: 2.2 * s,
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
      <View
        style={{
          position: 'absolute',
          width: 11 * s,
          height: 2.2 * s,
          borderRadius: 1 * s,
          backgroundColor: color,
          transform: [{ rotate: '45deg' }],
        }}
      />
      <View
        style={{
          position: 'absolute',
          width: 11 * s,
          height: 2.2 * s,
          borderRadius: 1 * s,
          backgroundColor: color,
          transform: [{ rotate: '-45deg' }],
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
