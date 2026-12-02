import { COLORS } from '../constants';
import { getReadableTextColor } from '../utils';

// Temporary: forced black; restore the siteSettings.mobileProjectBackground lookup afterwards.
const FORCED_BACKGROUND = COLORS.primary;

export const useMobileProjectColors = () => ({
  background: FORCED_BACKGROUND,
  foreground: getReadableTextColor(FORCED_BACKGROUND),
});
