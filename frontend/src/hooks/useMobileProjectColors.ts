import { useGetSiteSettings } from '../queries/useGetSiteSettings';
import {
  DEFAULT_MOBILE_PROJECT_BACKGROUND,
  getReadableTextColor,
} from '../utils';

export const useMobileProjectColors = () => {
  const { data } = useGetSiteSettings();
  const background =
    data?.mobileProjectBackground || DEFAULT_MOBILE_PROJECT_BACKGROUND;
  return { background, foreground: getReadableTextColor(background) };
};
