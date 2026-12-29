import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import type { ReactNode } from 'react';
import type { KnowledgePoint } from '../learning';
import { palette } from './tokens';

type IconProps = { color: string; size?: number; filled?: boolean };

function Icon({ size = 22, color, children }: IconProps & { children: ReactNode }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <G fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
        {children}
      </G>
    </Svg>
  );
}

export function PracticeIcon(props: IconProps) {
  return <Icon {...props}><Path d="m4 15 12-12q1.5-1.5 3 0l2 2q1.4 1.4 0 2.8L9 20l-6 1zM14 5l5 5M4 15l5 5" /></Icon>;
}

export function ReviewIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Rect x="4" y="4" width="16" height="18" rx="3" fill={props.filled ? '#C1E5FF' : 'none'} />
      <Rect x="8" y="2" width="8" height="5" rx="1.5" fill={props.filled ? palette.primary : palette.canvas} />
      <Path d="M8 11h8m-8 4h5" />
      {props.filled && <><Circle cx="17.5" cy="17.5" r="5.5" fill={palette.accent} /><Path d="m15 17.5 1.7 1.6 3-3.2" /></>}
    </Icon>
  );
}

export function StatsIcon(props: IconProps) {
  return <Icon {...props}><Path d="M4 20v-6m8 6V4m8 16V9" strokeWidth={3.6} /></Icon>;
}

export function ProfileIcon(props: IconProps) {
  return <Icon {...props}><Circle cx="12" cy="7.5" r="5" /><Path d="M3 21v-1c0-3.8 4.5-5.5 9-5.5s9 1.7 9 5.5v1z" /></Icon>;
}

export function BookmarkIcon(props: IconProps) {
  return <Icon {...props}><Path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-4.5z" fill={props.filled ? props.color : 'none'} /></Icon>;
}

export function FormulaIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Path d="M2 4q5-2 10 1 5-3 10-1v16q-5-2-10 1-5-3-10-1z" fill="#FDFBEE" />
      <Path d="M12 5v16M4.5 9H9m-4.5 4H8" />
      <Path d="M15 3h4v10l-2-2-2 2z" fill={palette.accent} />
    </Icon>
  );
}

export function ChevronIcon({ direction = 'left', ...props }: IconProps & { direction?: 'left' | 'right' | 'up' | 'down' }) {
  const paths = { left: 'm15 5-7 7 7 7', right: 'm9 5 7 7-7 7', up: 'm5 15 7-7 7 7', down: 'm5 9 7 7 7-7' };
  return <Icon size={16} {...props}><Path strokeWidth={2.6} d={paths[direction]} /></Icon>;
}

export function ArrowIcon({ direction = 'right', ...props }: IconProps & { direction?: 'left' | 'right' }) {
  return <Icon {...props}><Path strokeWidth={2.3} d={direction === 'left' ? 'M21 12H3m8-8-8 8 8 8' : 'M3 12h18m-8-8 8 8-8 8'} /></Icon>;
}

export function CheckIcon(props: IconProps) {
  return <Icon {...props}><Path strokeWidth={2.8} d="m4 12 5 5L20 6" /></Icon>;
}

export function CloseIcon(props: IconProps) {
  return <Icon {...props}><Path strokeWidth={2.8} d="M5 5l14 14M5 19 19 5" /></Icon>;
}

export function AlertIcon(props: IconProps) {
  return <Icon {...props}><Circle cx="12" cy="12" r="10" /><Path d="M12 7v6m0 4h.01" /></Icon>;
}

export function TimerIcon(props: IconProps) {
  return <Icon {...props}><Circle cx="12" cy="13.5" r="8.5" /><Path d="M12 5V2m-2 0h4m4 5 2-2m-8 4v5l3 1.5" /></Icon>;
}

export function BulbIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <Path d="M9 17q0-2-1.5-3.5a6 6 0 1 1 9 0Q15 15 15 17Z" fill={palette.accent} />
      <Path d="M10 20h4m-3 2h2M12 1v1M3.5 3.5 5 5M1 10h2m16-5 1.5-1.5M21 10h2" />
    </Icon>
  );
}

export function ServerIcon(props: IconProps) {
  return (
    <Icon {...props}>
      {[3, 12].map(y => (
        <G key={y}>
          <Rect x="2" y={y} width="20" height="9" rx="2.5" />
          <Circle cx="17" cy={y + 4.5} r="1.65" fill={palette.accent} strokeWidth="1" />
        </G>
      ))}
    </Icon>
  );
}

export function OfflineIcon(props: IconProps) {
  return <Icon {...props}><Path d="M3 3l18 18M2 8q2-1.5 4-2.2M10 5q6-1 12 3M5 12q2-1.5 5-2m5 .5 4 1.5M8.5 16q3.5-2.5 7 0M12 20h.01" strokeWidth="2.5" /></Icon>;
}

export function DieIcon() {
  return (
    <Svg width={34} height={36} viewBox="0 0 34 36" aria-hidden>
      <Path d="M14 2q3-1.5 6 0l11 6q2 1 2 4v12q0 3-3 5l-10 5q-3 1.5-6 0L4 29q-3-2-3-5V12q0-3 2-4Z" fill={palette.primary} />
      <Path d="M2 10l15 8 15-8M17 18v16" fill="none" stroke="#5C89FF" strokeWidth={1.5} />
      <G fill="white">
        <Circle cx="17" cy="9.5" r="2.7" />
        <Circle cx="7" cy="17.8" r="2" /><Circle cx="11.5" cy="26" r="2" />
        <Circle cx="21.7" cy="27.5" r="1.75" /><Circle cx="25" cy="22.3" r="1.75" /><Circle cx="28.3" cy="17.1" r="1.75" />
      </G>
    </Svg>
  );
}

export function TopicIcon({ id, size = 40 }: { id: KnowledgePoint; size?: number }) {
  return (
    <Svg width={size * 1.32} height={size} viewBox="0 0 56 42" aria-hidden>
      <G stroke={palette.primary} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" fill="none">
        {id === 'classical_prob' && (
          <>
            <Path d="M11 12 28 4l17 8v18l-17 9-17-9zM11 12l17 9 17-9M28 21v18" />
            <Path strokeWidth="3.6" d="M28 12h.1M17 21v.1M22 29v.1M33 30v.1M36 25v.1M39 20v.1" />
          </>
        )}
        {id === 'conditional_prob' && (
          <>
            <Path d="M28 10a15 15 0 0 1 0 22 15 15 0 0 1 0-22z" fill="#CBDCFF" stroke="none" />
            <Circle cx="18" cy="21" r="15" /><Circle cx="38" cy="21" r="15" />
            <Path d="m11 25 3-8 3 8m-5-3h4m22-5v8h3c4 0 4-4 0-4h-3 3c3 0 3-4 0-4z" strokeWidth={1.5} />
          </>
        )}
        {id === 'independence' && (
          <>
            <Circle cx="14" cy="21" r="12" /><Circle cx="42" cy="21" r="12" />
            <Path d="m11 25 3-8 3 8m-5-3h4m23-5v8h3c4 0 4-4 0-4h-3 3c3 0 3-4 0-4z" strokeWidth={1.6} />
          </>
        )}
        {id === 'expectation_variance' && (
          <>
            <Path d="M3 32h50M4 31C19 31 18 6 28 6s9 25 24 25" />
            <Path d="M28 9v27" strokeDasharray="3 4" strokeWidth={1.5} />
          </>
        )}
      </G>
    </Svg>
  );
}
