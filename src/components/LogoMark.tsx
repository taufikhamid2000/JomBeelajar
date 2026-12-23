import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

/** The JomBeelajar "B" in black on a yellow disc, with a teal dot. Same family as the JomDuit "D". */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" accessibilityLabel="JomBeelajar logo">
      <Circle cx={16} cy={16} r={15} fill="#eab308" />
      <Path d="M11.2 9.4v13.2h5.6a3.6 3.6 0 0 0 0-7.2h-5.6M11.2 9.4h4.6a3 3 0 0 1 0 6" fill="none" stroke="#000000" strokeWidth={2.9} strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={23.6} cy={22.4} r={1.9} fill="#0f766e" />
    </Svg>
  );
}
