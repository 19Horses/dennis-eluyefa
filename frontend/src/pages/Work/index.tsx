import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Loading } from '../../components/Loading';
import { preloadGallery } from '../../galleryPreload';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useMobileProjectColors } from '../../hooks/useMobileProjectColors';
import { COLORS } from '../../constants';
import { useGetSiteSettings } from '../../queries/useGetSiteSettings';
import { useGetProjects, type ProjectType } from '../../queries/useGetProjects';
import {
  buildSanityImageSrcSet,
  getSanityImageUrl,
  IMAGE_WIDTHS,
} from '../../sanityImage';
import { animateScrollToTop, type ScrollToTopHandle } from '../../utils';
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
  const { background: mobileProjectBackground } = useMobileProjectColors();
  const projectBackground = isMobile ? mobileProjectBackground : COLORS.primary;
  const containerRef = useRef<HTMLDivElement>(null);
  const exitingRef = useRef(false);
  const exitTimersRef = useRef<number[]>([]);
  const scrollToTopRef = useRef<ScrollToTopHandle | null>(null);
  const [fadeBottom, setFadeBottom] = useState(0);
  const [exitingSlug, setExitingSlug] = useState<string | null>(null);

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
  }, []);

  const closeOverlay = useCallback(() => {
    const next = new URLSearchParams(searchParams);
    next.delete(PROJECT_QUERY_KEY);
    setSearchParams(next, { replace: true });
    // Restore grid after overlay exit so cards can fade back in.
    resetExitAnimation();
  }, [resetExitAnimation, searchParams, setSearchParams]);

  const openProject = useCallback(
    (slug: string) => {
      if (exitingRef.current) return;
      exitingRef.current = true;

      const galleryReady = isMobile
        ? preloadGallery(
            data?.find((p) => p.slug.current === slug)?.images ?? [],
            {
              waitFor: MOBILE_READY_IMAGES,
              timeoutMs: MOBILE_PRELOAD_TIMEOUT_MS,
            }
          )
        : null;

      // Fade every tile, scroll to top, then leave.
      setExitingSlug(slug);

      const afterFadeId = window.setTimeout(() => {
        if (!exitingRef.current) return;

        if (isMobile) {
          void galleryReady?.then(() => {
            if (!exitingRef.current) return;
            const next = new URLSearchParams(searchParams);
            next.set(PROJECT_QUERY_KEY, slug);
            setSearchParams(next, { replace: false });
          });
          return;
        }

        const goToProject = () => {
          if (!exitingRef.current) return;
          navigate(`/work/${slug}`);
        };

        const layoutScroller = document.querySelector<HTMLElement>(
          '[data-layout-scroll]'
        );
        if (layoutScroller && layoutScroller.scrollTop > 1) {
          const handle = animateScrollToTop(layoutScroller);
          scrollToTopRef.current = handle;
          void handle.promise.then(() => {
            scrollToTopRef.current = null;
            goToProject();
          });
          return;
        }

        goToProject();
      }, WORK_EXIT_MS);

      exitTimersRef.current = [afterFadeId];
    },
    [data, isMobile, navigate, searchParams, setSearchParams]
  );

  if (isLoading) {
    return <Loading />;
  }

  if (isError) {
    return <p>Error!</p>;
  }

  const background = overlayOpen ? projectBackground : workBackground;

  return (
    <WorkWrapper $fadeBottom={fadeBottom} $background={background}>
      <WorkContainer ref={containerRef}>
        {data?.map((project) => {
          const slug = project.slug.current;

          return (
            <ProjectCard
              key={project._id}
              data-project-slug={slug}
              $exitHide={Boolean(exitingSlug)}
              onPointerEnter={() => prefetchProjectGallery(project)}
              onFocus={() => prefetchProjectGallery(project)}
              onClick={() => openProject(slug)}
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
