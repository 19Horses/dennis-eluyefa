import { useEffect, useRef } from 'react';
import { Outlet, useLocation, useSearchParams } from 'react-router';
import { styled } from 'styled-components';
import { COLORS } from '../constants';
import { useIsMobile } from '../hooks/useIsMobile';
import { useGetSiteSettings } from '../queries/useGetSiteSettings';
import {
  animateScrollToTop,
  DEFAULT_MOBILE_PROJECT_BACKGROUND,
} from '../utils';
import Footer from './Footer';
import Nav from './Nav';

const PAGE_BG_TRANSITION = 'background-color 0.55s ease';

const LayoutContainer = styled.div<{
  $lockScroll: boolean;
  $pageScroll: boolean;
}>`
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100dvh;
  min-height: 0;
  box-sizing: border-box;
  overflow: ${({ $lockScroll }) => ($lockScroll ? 'hidden' : 'auto')};
  overscroll-behavior: ${({ $lockScroll }) => ($lockScroll ? 'none' : 'auto')};
  scroll-snap-type: ${({ $lockScroll, $pageScroll }) =>
    $lockScroll || $pageScroll ? 'none' : 'y mandatory'};
  scroll-behavior: smooth;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }

  @media (max-width: 768px) {
    overflow: hidden;
    /* Allow Safari pull-to-refresh; contain sideways only */
    overscroll-behavior-x: none;
    overscroll-behavior-y: auto;
    scroll-snap-type: none;
  }
`;

const PageViewport = styled.div<{
  $isLanding: boolean;
  $pageScroll: boolean;
}>`
  position: relative;
  flex: ${({ $pageScroll }) => ($pageScroll ? '0 0 auto' : '0 0 100dvh')};
  width: 100%;
  /* Keep footer pinned to the first viewport while content/loading is short */
  min-height: ${({ $pageScroll }) =>
    $pageScroll ? 'calc(100dvh - 10dvh)' : '100dvh'};
  height: ${({ $pageScroll }) => ($pageScroll ? 'auto' : '100dvh')};
  display: flex;
  flex-direction: column;
  overflow: ${({ $pageScroll }) => ($pageScroll ? 'visible' : 'hidden')};
  background-color: ${({ $isLanding }) =>
    $isLanding ? COLORS.primary : COLORS.secondary};
  transition: background-color 0.45s ease;
  box-sizing: border-box;
  scroll-snap-align: ${({ $pageScroll }) => ($pageScroll ? 'none' : 'start')};
  scroll-snap-stop: ${({ $pageScroll }) => ($pageScroll ? 'normal' : 'always')};
`;

const LandingContent = styled.div`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  min-height: 0;
  background-color: ${COLORS.primary};
  overflow: hidden;
  box-sizing: border-box;

  > * {
    width: 100%;
    height: 100%;
    min-height: 0;
  }
`;

const LayoutContent = styled.div<{
  $pageScroll: boolean;
  $background: string;
}>`
  width: 100%;
  min-height: ${({ $pageScroll }) =>
    $pageScroll ? 'calc(100dvh - 10dvh)' : '0'};
  height: auto;
  flex: ${({ $pageScroll }) => ($pageScroll ? '1 0 auto' : '1 1 0')};
  padding-top: 10dvh;
  background-color: ${({ $background }) => $background};
  transition: ${PAGE_BG_TRANSITION};
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: ${({ $pageScroll }) =>
    $pageScroll ? 'flex-start' : 'center'};
  overflow: ${({ $pageScroll }) => ($pageScroll ? 'visible' : 'hidden')};
  box-sizing: border-box;

  > * {
    width: 100%;
    height: ${({ $pageScroll }) => ($pageScroll ? 'auto' : '100%')};
    /* Fill below nav even while Outlet is loading (avoids footer jump) */
    min-height: ${({ $pageScroll }) =>
      $pageScroll ? 'calc(100dvh - 20dvh)' : '0'};
  }

  @media (max-width: 768px) {
    padding-top: 0;
  }
`;

const Layout = () => {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const isMobile = useIsMobile();
  const { data: settings } = useGetSiteSettings();
  const layoutScrollRef = useRef<HTMLDivElement>(null);
  const isLanding = location.pathname === '/' && !isMobile;
  const lockContactMobileScroll = isMobile && location.pathname === '/contact';
  // Desktop work: one continuous page scroll (nav + grid + footer).
  const isWorkPageScroll = !isMobile && location.pathname === '/work';

  const workBg = settings?.workBackground || COLORS.primary;
  const mobileProjectBg =
    settings?.mobileProjectBackground || DEFAULT_MOBILE_PROJECT_BACKGROUND;
  const isWorkIndex = location.pathname === '/work';
  const isProjectRoute =
    location.pathname.startsWith('/work/') && location.pathname !== '/work';
  const mobileProjectOpen =
    isMobile && isWorkIndex && Boolean(searchParams.get('project'));

  // Deep-linked project pages: ensure header is visible with the same timing.
  useEffect(() => {
    if (!isProjectRoute || isMobile) return;
    const scroller = layoutScrollRef.current;
    if (!scroller || scroller.scrollTop <= 1) return;
    const { cancel } = animateScrollToTop(scroller);
    return cancel;
  }, [isProjectRoute, location.pathname, isMobile]);

  let contentBackground = COLORS.primary;
  if (isWorkIndex && !mobileProjectOpen) {
    contentBackground = workBg;
  } else if (mobileProjectOpen || (isMobile && isProjectRoute)) {
    contentBackground = mobileProjectBg;
  }

  return (
    <LayoutContainer
      ref={layoutScrollRef}
      data-layout-scroll
      $lockScroll={lockContactMobileScroll}
      $pageScroll={isWorkPageScroll}
    >
      <PageViewport $isLanding={isLanding} $pageScroll={isWorkPageScroll}>
        <Nav onLanding={isLanding} />
        {isLanding ? (
          <LandingContent>
            <Outlet />
          </LandingContent>
        ) : (
          <LayoutContent
            $pageScroll={isWorkPageScroll}
            $background={contentBackground}
          >
            <Outlet />
          </LayoutContent>
        )}
      </PageViewport>
      {!lockContactMobileScroll && <Footer attached={isWorkPageScroll} />}
    </LayoutContainer>
  );
};

export default Layout;
