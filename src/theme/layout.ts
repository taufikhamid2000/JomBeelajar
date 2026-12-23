import { useLayoutEffect, useState } from 'react';
import { Platform, useWindowDimensions } from 'react-native';
import { space, TABLET } from './tokens';

/** Screen gutter (16 on phones, 24 from tablet width) and the tablet flag. */
export function useLayout() {
  const { width } = useWindowDimensions();
  const isTablet = width >= TABLET;
  return { isTablet, gutter: isTablet ? space.xl : space.lg, width };
}

/** Keep the first responsive public render identical to Expo's static export. */
export function usePublicWidth() {
  const { width } = useWindowDimensions();
  const [ready, setReady] = useState(Platform.OS !== 'web');
  useLayoutEffect(() => setReady(true), []);
  return ready ? width : 390;
}
