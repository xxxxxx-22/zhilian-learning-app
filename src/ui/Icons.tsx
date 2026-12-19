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
  return <Icon {...props}><Path d="M10 3.2a9 9 0 1 0 10.8 10.9H10zM14 2.4V10h7.6A9 9 0 0 0 14 2.4Z" /></Icon>;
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

export function TopicIcon({ id, size = 40 }: { id: KnowledgePoint; size?: number }) {
  const blue = '#BBD5FF';
  const yellow = palette.accent;
  return (
    <Svg width={size} height={size} viewBox="0 0 44 44" aria-hidden>
      <G stroke={palette.ink} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" fill="none">
        {id === 'classical_prob' && (
          <>
            <Path d="M5 14 21 5l17 9v17l-16 9-17-9z" fill="white" />
            <Path d="m5 14 17 9 16-9v17l-16 9-17-9z" fill={blue} />
            <Path d="M22 23 38 14v17l-16 9z" fill={yellow} />
            <Path strokeWidth="4" d="M21 14h1M11 22v.1M16 31v.1M27 32v.1M30 27v.1M33 22v.1" />
          </>
        )}
        {id === 'conditional_prob' && (
          <>
            <Circle cx="15" cy="22" r="13" fill={blue} />
            <Circle cx="29" cy="22" r="13" fill="#FFF0BA" />
            <Path d="M22 11a13 13 0 0 1 0 22 13 13 0 0 1 0-22z" fill={yellow} />
          </>
        )}
        {id === 'independence' && (
          <>
            <G rotation={-14} origin="14,22">
              <Rect x="4" y="8" width="19" height="27" rx="4" fill={blue} />
              <Path d="M14 14v9m-4-4.5h8" />
            </G>
            <G rotation={12} origin="29,24">
              <Rect x="19" y="10" width="19" height="27" rx="4" fill={yellow} />
              <Path d="m28.5 17 5 6.5-5 6.5-5-6.5z" fill="white" />
            </G>
          </>
        )}
        {id === 'expectation_variance' && (
          <>
            <Rect x="5" y="22" width="8" height="15" rx="1.5" fill={blue} />
            <Rect x="18" y="14" width="8" height="23" rx="1.5" fill="#FFFFFF" />
            <Rect x="31" y="6" width="8" height="31" rx="1.5" fill={yellow} />
          </>
        )}
      </G>
    </Svg>
  );
}
