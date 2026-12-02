import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Loading } from '../../components/Loading';
import { preloadGallery } from '../../galleryPreload';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useMobileProjectColors } from '../../hooks/useMobileProjectColors';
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
const MOBILE_PRELOAD_TIMEOUT_MS = 2500;
const MOBILE_READY_IMAGES = 2;
const WORK_RETURN_SLUG_KEY = 'work:return-slug';

const prefetchedGalleryUrls = new Set<string>();

/** In-memory + sessionStorage so Strict Mode remounts don’t lose the slug. */
let pendingReturnSlug: string | null = null;

function saveWorkReturnSlug(slug: string) {
  pendingReturnSlug = slug;
  try {
    sessionStorage.setItem(WORK_RETURN_SLUG_KEY, slug);
  } catch {
    // Private mode / blocked storage — memory ref still works in-session.
  }
}

function peekWorkReturnSlug(): string | null {
  if (pendingReturnSlug) return pendingReturnSlug;
  try {
    return sessionStorage.getItem(WORK_RETURN_SLUG_KEY);
  } catch {
    return null;
  }
}

function clearWorkReturnSlug() {
  pendingReturnSlug = null;
  try {
    sessionStorage.removeItem(WORK_RETURN_SLUG_KEY);
  } catch {
    // ignore
  }
}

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
  const { background: mobileProjectBackground } = useMobileProjectColors();
  const projectBackground = isMobile ? mobileProjectBackground : COLORS.primary;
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
  /** After tiles exit, ease to black before routing to the project page. */
  const [bridgeBlack, setBridgeBlack] = useState(false);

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

  // Restore the last opened project’s row into view when returning to Work.
  useLayoutEffect(() => {
    if (isLoading || !data || overlayOpen) return;

    const returnSlug = peekWorkReturnSlug();
    if (!returnSlug) return;

    let cancelled = false;
    let retryId = 0;

    const restore = () => {
      if (cancelled) return false;

      const grid = containerRef.current;
      if (!grid) return false;

      const card = Array.from(grid.children).find(
        (el): el is HTMLElement =>
          el instanceof HTMLElement && el.dataset.projectSlug === returnSlug
      );
      if (!card) return false;

      const scroller = isMobile
        ? grid
        : document.querySelector<HTMLElement>('[data-layout-scroll]');
      if (!scroller) return false;

      scroller.scrollTop = getScrollTopToCenterCard(card, scroller);
      clearWorkReturnSlug();
      return true;
    };

    // Wait for layout paint; retry once if the card isn’t ready yet.
    const frame = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (restore()) return;
        retryId = window.setTimeout(() => {
          restore();
        }, 100);
      });
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
      window.clearTimeout(retryId);
    };
  }, [data, isLoading, isMobile, overlayOpen]);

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
      saveWorkReturnSlug(slug);

      const galleryReady = isMobile
        ? preloadGallery(
            data?.find((p) => p.slug.current === slug)?.images ?? [],
            {
              waitFor: MOBILE_READY_IMAGES,
              timeoutMs: MOBILE_PRELOAD_TIMEOUT_MS,
            }
          )
        : null;

      const grid = containerRef.current;
      const firstCard = grid?.firstElementChild as HTMLElement | null;
      const isTopRow =
        Boolean(firstCard) &&
        Math.abs(card.offsetTop - firstCard!.offsetTop) < 2;

      const startExitFade = () => {
        if (!exitingRef.current) return;

        // Others fade out, clicked tile holds — then scroll / navigate.
        setExitingSlug(slug);
        setExitPhase('others');

        const expandHoldId = window.setTimeout(() => {
          setExitPhase('selected');

          const afterExpandId = window.setTimeout(() => {
            if (isMobile) {
              void galleryReady?.then(() => {
                if (!exitingRef.current) return;
                const next = new URLSearchParams(searchParams);
                next.set(PROJECT_QUERY_KEY, slug);
                setSearchParams(next, { replace: false });
              });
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

            // Top row is already at the header — skip scroll-to-top wait.
            if (isTopRow) {
              finishToProject();
              return;
            }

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
      // Top row stays put — no centering scroll either.
      if (!isTopRow) {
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
      }

      startExitFade();
    },
    [data, isMobile, navigate, searchParams, setSearchParams]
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
      <WorkContainer ref={containerRef}>
        {data?.map((project) => {
          const slug = project.slug.current;
          const exitKeep = exitingSlug === slug && exitPhase === 'others';
          const exitSelected = exitingSlug === slug && exitPhase === 'selected';
          const exitHide = Boolean(exitingSlug) && exitingSlug !== slug;

          return (
            <ProjectCard
              key={project._id}
              data-project-slug={slug}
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
