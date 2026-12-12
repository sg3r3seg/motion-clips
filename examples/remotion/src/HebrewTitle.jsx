import React from 'react';
import { AbsoluteFill, spring, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import '@fontsource/heebo/900.css';

export const HebrewTitle = ({ text, sub }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 12 } });
  const fade = interpolate(frame, [20, 40], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill dir="rtl" style={{ background: '#0b1026', color: '#fff', fontFamily: 'Heebo', fontWeight: 900, justifyContent: 'center', alignItems: 'center' }}>
      <div style={{ fontSize: 110, transform: `scale(${pop})` }}>{text}</div>
      <div style={{ fontSize: 54, color: '#00e5ff', opacity: fade }}>{sub}</div>
    </AbsoluteFill>
  );
};
