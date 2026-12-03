import { COLORS } from '../constants';
import { useGetSiteSettings } from '../queries/useGetSiteSettings';
import { getReadableTextColor } from '../utils';

export const useProjectColors = () => {
  const { data: settings } = useGetSiteSettings();
  const background = settings?.projectBackground || COLORS.primary;
  return { background, foreground: getReadableTextColor(background) };
};
