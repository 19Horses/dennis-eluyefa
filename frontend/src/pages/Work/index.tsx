import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Loading } from '../../components/Loading';
import { useCircleCursor } from '../../hooks/useCircleCursor';
import { useIsMobile } from '../../hooks/useIsMobile';
import { COLORS, PAGE_BG_TRANSITION_MS } from '../../constants';
import { useGetSiteSettings } from '../../queries/useGetSiteSettings';
import { useGetProjects, type ProjectType } from '../../queries/useGetProjects';
import {
  buildSanityImageSrcSet,
  getSanityImageUrl,
  IMAGE_WIDTHS,
} from '../../sanityImage';
import {
  animateScrollTo,
  animateScrollToTop,
  DEFAULT_MOBILE_PROJECT_BACKGROUND,
  getScrollTopToCenterCard,
  type ScrollToTopHandle,
} from '../../utils';
import { ProjectOverlay } from './ProjectOverlay';
import {
  ProjectCard,
  ProjectImage,
  ProjectTitle,
  WORK_EXIT_MS,
  WorkContainer,
  WorkWrapper,
} from './styles';

const GRID_IMAGE_OPTIONS = { width: IMAGE_WIDTHS.grid };
const GALLERY_IMAGE_OPTIONS = { width: IMAGE_WIDTHS.gallery };
const PROJECT_QUERY_KEY = 'project';

const prefetchedGalleryUrls = new Set<string>();

function prefetchProjectGallery(project: ProjectType) {
  const firstImages = project.images?.slice(0, 2) ?? [];

  firstImages.forEach((image) => {
    [1, 2].forEach((dpr) => {
      const src = getSanityImageUrl(image, {
        ...GALLERY_IMAGE_OPTIONS,
        width: Math.round(IMAGE_WIDTHS.gallery * dpr),
      });
      if (!src || prefetchedGalleryUrls.has(src)) return;

      prefetchedGalleryUrls.add(src);
      const preload = new Image();
      preload.decoding = 'async';
      preload.src = src;
    });
  });
}

function Work() {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data, isLoading, isError } = useGetProjects();
  const { data: settings } = useGetSiteSettings();
  const workBackground = settings?.workBackground || COLORS.primary;
  const projectBackground = isMobile
    ? settings?.mobileProjectBackground || DEFAULT_MOBILE_PROJECT_BACKGROUND
    : COLORS.primary;
  const containerRef = useRef<HTMLDivElement>(null);
  const exitingRef = useRef(false);
  const exitTimersRef = useRef<number[]>([]);
  const scrollToTopRef = useRef<ScrollToTopHandle | null>(null);
  const [fadeBottom, setFadeBottom] = useState(0);
  const [exitingSlug, setExitingSlug] = useState<string | null>(null);
  /** `others` = fade siblings; `selected` = then fade the chosen card */
  const [exitPhase, setExitPhase] = useState<'others' | 'selected' | null>(
    null
  );
  const [isHovering, setIsHovering] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  /** After tiles exit, ease to black before routing to the project page. */
  const [bridgeBlack, setBridgeBlack] = useState(false);

  useCircleCursor(!isMobile && isHovering, isPressed);

  useEffect(
    () => () => {
      exitTimersRef.current.forEach((id) => window.clearTimeout(id));
      scrollToTopRef.current?.cancel();
    },
    []
  );

  const activeSlug = searchParams.get(PROJECT_QUERY_KEY);
  // Mobile keeps the in-place overlay; desktop always uses the project page.
  const overlayOpen = isMobile && Boolean(activeSlug);

  const updateFade = useCallback(() => {
    // Desktop work scrolls the page; bottom fade is mobile-only.
    if (!isMobile) {
      setFadeBottom(0);
      return;
    }

    const el = containerRef.current;
    if (!el) return;

    const ramp = 10;
    const min = 0.25;
    const distBottom = el.scrollHeight - el.scrollTop - el.clientHeight;

    const intensity = (dist: number) =>
      Math.min(1, min + ((1 - min) * Math.min(dist, ramp)) / ramp);

    setFadeBottom(intensity(distBottom));
  }, [isMobile]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !isMobile) {
      setFadeBottom(0);
      return;
    }

    updateFade();
    el.addEventListener('scroll', updateFade, { passive: true });

    const ro = new ResizeObserver(updateFade);
    ro.observe(el);

    return () => {
      el.removeEventListener('scroll', updateFade);
      ro.disconnect();
    };
  }, [updateFade, data, isMobile]);

  const resetExitAnimation = useCallback(() => {
    exitTimersRef.current.forEach((id) => window.clearTimeout(id));
    exitTimersRef.current = [];
    scrollToTopRef.current?.cancel();
    scrollToTopRef.current = null;
    exitingRef.current = false;
    setExitingSlug(null);
    setExitPhase(null);
    setBridgeBlack(false);
  }, []);

  const closeOverlay = useCallback(() => {
    const next = new URLSearchParams(searchParams);
    next.delete(PROJECT_QUERY_KEY);
    setSearchParams(next, { replace: true });
    // Restore grid after overlay exit so cards can fade back in.
    resetExitAnimation();
  }, [resetExitAnimation, searchParams, setSearchParams]);

  const openProject = useCallback(
    (slug: string, card: HTMLElement) => {
      if (exitingRef.current) return;
      exitingRef.current = true;

      const startExitFade = () => {
        if (!exitingRef.current) return;

        // Others fade out, clicked tile holds — then scroll / navigate.
        setExitingSlug(slug);
        setExitPhase('others');

        const expandHoldId = window.setTimeout(() => {
          setExitPhase('selected');

          const afterExpandId = window.setTimeout(() => {
            if (isMobile) {
              const next = new URLSearchParams(searchParams);
              next.set(PROJECT_QUERY_KEY, slug);
              setSearchParams(next, { replace: false });
              return;
            }

            const finishToProject = () => {
              setBridgeBlack(true);
              const navId = window.setTimeout(() => {
                navigate(`/work/${slug}`, {
                  state: { projectBgFrom: COLORS.primary },
                });
              }, PAGE_BG_TRANSITION_MS);
              exitTimersRef.current = [navId];
            };

            // After exit: scroll header into view, then leave.
            const layoutScroller = document.querySelector<HTMLElement>(
              '[data-layout-scroll]'
            );
            if (layoutScroller && layoutScroller.scrollTop > 1) {
              const handle = animateScrollToTop(layoutScroller);
              scrollToTopRef.current = handle;
              void handle.promise.then(() => {
                scrollToTopRef.current = null;
                if (!exitingRef.current) return;
                finishToProject();
              });
              return;
            }

            finishToProject();
          }, WORK_EXIT_MS);

          exitTimersRef.current.push(afterExpandId);
        }, WORK_EXIT_MS);

        exitTimersRef.current = [expandHoldId];
      };

      // Center the clicked row in view before the exit animation.
      const scroller = isMobile
        ? containerRef.current
        : document.querySelector<HTMLElement>('[data-layout-scroll]');

      if (scroller) {
        const targetTop = getScrollTopToCenterCard(card, scroller);
        if (Math.abs(scroller.scrollTop - targetTop) > 1) {
          const handle = animateScrollTo(scroller, targetTop);
          scrollToTopRef.current = handle;
          void handle.promise.then(() => {
            scrollToTopRef.current = null;
            startExitFade();
          });
          return;
        }
      }

      startExitFade();
    },
    [isMobile, navigate, searchParams, setSearchParams]
  );

  if (isLoading) {
    return <Loading />;
  }

  if (isError) {
    return <p>Error!</p>;
  }

  // Keep work bg through tile exit; black bridge, then Layout eases to CMS bg.
  const background = bridgeBlack
    ? COLORS.primary
    : overlayOpen
    ? projectBackground
    : workBackground;

  return (
    <WorkWrapper $fadeBottom={fadeBottom} $background={background}>
      <WorkContainer
        ref={containerRef}
        onMouseEnter={() => setIsHovering(true)}
        onMouseMove={() => setIsHovering(true)}
        onMouseLeave={() => {
          setIsHovering(false);
          setIsPressed(false);
        }}
        onMouseDown={() => setIsPressed(true)}
        onMouseUp={() => setIsPressed(false)}
      >
        {data?.map((project) => {
          const slug = project.slug.current;
          const exitKeep = exitingSlug === slug && exitPhase === 'others';
          const exitSelected = exitingSlug === slug && exitPhase === 'selected';
          const exitHide = Boolean(exitingSlug) && exitingSlug !== slug;

          return (
            <ProjectCard
              key={project._id}
              $exitHide={exitHide}
              $exitKeep={exitKeep}
              $exitSelected={exitSelected}
              onPointerEnter={() => prefetchProjectGallery(project)}
              onFocus={() => prefetchProjectGallery(project)}
              onClick={(event) => openProject(slug, event.currentTarget)}
            >
              <ProjectImage
                src={getSanityImageUrl(project.images[0], GRID_IMAGE_OPTIONS)}
                srcSet={buildSanityImageSrcSet(
                  project.images[0],
                  GRID_IMAGE_OPTIONS
                )}
                alt={project.title}
                loading="eager"
                decoding="async"
                draggable={false}
              />
              <ProjectTitle>{project.title}</ProjectTitle>
            </ProjectCard>
          );
        })}
      </WorkContainer>

      {overlayOpen && activeSlug && (
        <ProjectOverlay slug={activeSlug} onClose={closeOverlay} />
      )}
    </WorkWrapper>
  );
}

export default Work;
