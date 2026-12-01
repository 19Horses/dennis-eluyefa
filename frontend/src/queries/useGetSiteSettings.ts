import { useQuery } from '@tanstack/react-query';
import { getApiUrl } from '../sanityIntegration';
import axios from 'axios';

export type SiteSettingsDoc = {
  workBackground?: string;
  mobileProjectBackground?: string;
  showTiktok?: boolean;
};

const query = `
  *[_type == "siteSettings"][0]{
    workBackground,
    mobileProjectBackground,
    showTiktok
  }
`;

const getSiteSettings = async (): Promise<{
  result: SiteSettingsDoc | null;
}> => {
  const response = await axios.get(getApiUrl(query));
  return response.data;
};

export const useGetSiteSettings = () => {
  return useQuery({
    queryKey: ['siteSettings'],
    queryFn: getSiteSettings,
    select: (res) => res.result,
  });
};
