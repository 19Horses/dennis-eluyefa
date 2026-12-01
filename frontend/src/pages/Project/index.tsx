import { useState, useCallback, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useGetProject } from '../../queries/useGetProjects';
import { NAV_PROJECT_FADE_MS } from '../../constants';
import { formatDate } from '../../utils';
import { useCircleCursor } from '../../hooks/useCircleCursor';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useMobileProjectColors } from '../../hooks/useMobileProjectColors';
import {
  buildSanityImageSrcSet,
  getSanityImageUrl,
  IMAGE_WIDTHS,
} from '../../sanityImage';
import { Loading } from '../../components/Loading';
import {
  ProjectContainer,
  DesktopScroller,
  DesktopSlide,
  DesktopSlideImage,
  ProjectMeta,
  ProjectTitle,
  ProjectDate,
  MobileGallery,
  MobileScroller,
  MobileSlide,
  MobileSlideImage,
  MobileCloseButton,
  MobileCloseIcon,
  MobileCounter,
} from './styles';

const GALLERY_IMAGE_OPTIONS = { width: IMAGE_WIDTHS.gallery };
const GALLERY_DPRS = [1, 2] as const;

function preloadImage(src: string) {
  return new Promise<void>((resolve) => {
    const image = new Image();
    image.decoding = 'async';

    const finish = () => {
      if (typeof image.decode === 'function') {
        image
          .decode()
          .then(() => resolve())
          .catch(() => resolve());
        return;
      }
      resolve();
    };

    image.onload = finish;
    image.onerror = () => resolve();
    image.src = src;

    if (image.complete && image.naturalWidth > 0) {
      finish();
    }
  });
}

function galleryPreloadUrls(
  image: Parameters<typeof getSanityImageUrl>[0]
): string[] {
  return GALLERY_DPRS.map((dpr) =>
    getSanityImageUrl(image, {
      ...GALLERY_IMAGE_OPTIONS,
      width: Math.round(IMAGE_WIDTHS.gallery * dpr),
    })
  ).filter((src): src is string => Boolean(src));
}

export default function Project() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const { background, foreground } = useMobileProjectColors();
  const { data, isLoading, isError } = useGetProject(slug ?? '');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [imagesReady, setImagesReady] = useState(false);
  const [chromeVisible, setChromeVisible] = useState(false);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const desktopScrollerRef = useRef<HTMLDivElement | null>(null);
  const [isHovering, setIsHovering] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  useCircleCursor(!isMobile && isHovering, isDragging);

  const images = data?.images ?? [];
  const count = images.length;
  const imageKeys = images.map((image) => image._key).join('|');

  useEffect(() => {
    setCurrentIndex(0);
    setImagesReady(false);
    setChromeVisible(false);
    setIsHovering(false);
    if (scrollerRef.current) {
      scrollerRef.current.scrollLeft = 0;
    }
    if (desktopScrollerRef.current) {
      desktopScrollerRef.current.scrollLeft = 0;
    }

    const chromeId = window.setTimeout(() => {
      setChromeVisible(true);
    }, NAV_PROJECT_FADE_MS);

    return () => window.clearTimeout(chromeId);
  }, [slug]);

  useEffect(() => {
    if (!data) {
      setImagesReady(false);
      return;
    }

    if (count === 0) {
      setImagesReady(true);
      return;
    }

    let cancelled = false;
    setImagesReady(false);

    const urls = [
      ...new Set(images.flatMap((image) => galleryPreloadUrls(image))),
    ];

    Promise.all(urls.map(preloadImage)).then(() => {
      if (!cancelled) {
        setImagesReady(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [count, data, imageKeys, images, slug]);

  useEffect(() => {
    if (isMobile || !imagesReady) return;

    const scroller = desktopScrollerRef.current;
    if (!scroller) return;

    const EASE_MS = 220;
    const maxScroll = () => scroller.scrollWidth - scroller.clientWidth;
    const clamp = (v: number) => Math.min(Math.max(v, 0), maxScroll());

    let pos = scroller.scrollLeft;
    let target = pos;
    let raf = 0;
    let lastFrame = 0;
    let startX = 0;
    let startScroll = 0;
    let dragging = false;
    let velocity = 0;
    let lastMoveX = 0;
    let lastMoveT = 0;

    const tick = (now: number) => {
      const dt = now - lastFrame;
      lastFrame = now;
      pos += (target - pos) * (1 - Math.exp(-dt / EASE_MS));
      scroller.scrollLeft = pos;
      if (Math.abs(target - pos) < 0.5) {
        pos = target;
        scroller.scrollLeft = pos;
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    const startEase = () => {
      if (raf) return;
      lastFrame = performance.now();
      raf = requestAnimationFrame(tick);
    };

    const stopEase = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      event.preventDefault();
      stopEase();
      dragging = true;
      pos = scroller.scrollLeft;
      target = pos;
      startX = lastMoveX = event.clientX;
      startScroll = pos;
      velocity = 0;
      lastMoveT = performance.now();
      scroller.setPointerCapture(event.pointerId);
      setIsDragging(true);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!dragging) return;
      const now = performance.now();
      const dt = now - lastMoveT;
      if (dt > 0) {
        velocity = 0.7 * ((lastMoveX - event.clientX) / dt) + 0.3 * velocity;
      }
      lastMoveX = event.clientX;
      lastMoveT = now;
      pos = clamp(startScroll - (event.clientX - startX));
      target = pos;
      scroller.scrollLeft = pos;
    };

    const endDrag = (event: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      scroller.releasePointerCapture(event.pointerId);
      setIsDragging(false);
      if (performance.now() - lastMoveT > 80) velocity = 0;
      target = clamp(pos + velocity * EASE_MS);
      startEase();
    };

    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      if (!raf) {
        pos = scroller.scrollLeft;
        target = pos;
      }
      target = clamp(target + event.deltaX);
      startEase();
    };

    scroller.addEventListener('pointerdown', onPointerDown);
    scroller.addEventListener('pointermove', onPointerMove);
    scroller.addEventListener('pointerup', endDrag);
    scroller.addEventListener('pointercancel', endDrag);
    scroller.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      stopEase();
      scroller.removeEventListener('pointerdown', onPointerDown);
      scroller.removeEventListener('pointermove', onPointerMove);
      scroller.removeEventListener('pointerup', endDrag);
      scroller.removeEventListener('pointercancel', endDrag);
      scroller.removeEventListener('wheel', onWheel);
    };
  }, [isMobile, count, imagesReady]);
  const handleMobileScroll = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller || scroller.clientWidth === 0) return;

    const nextIndex = Math.round(scroller.scrollLeft / scroller.clientWidth);
    setCurrentIndex(Math.min(Math.max(nextIndex, 0), Math.max(count - 1, 0)));
  }, [count]);

  if (isError) {
    return <p>Error!</p>;
  }

  // Cached RQ data can arrive instantly — still wait until images decode.
  if (isLoading || !data || (count > 0 && !imagesReady)) {
    return <Loading />;
  }

  if (count === 0) {
    return (
      <ProjectContainer $mobileBackground={background}>
        {isMobile ? (
          <MobileGallery $background={background}>
            <MobileCloseButton
              $color={foreground}
              $reveal={chromeVisible}
              type="button"
              aria-label="Close project"
              onClick={() => navigate('/work')}
            >
              <MobileCloseIcon />
            </MobileCloseButton>
            <ProjectMeta>
              <ProjectTitle $color={foreground}>{data?.title}</ProjectTitle>
              <ProjectDate $color={foreground}>
                {formatDate(data?.date)}
              </ProjectDate>
            </ProjectMeta>
          </MobileGallery>
        ) : null}
      </ProjectContainer>
    );
  }

  if (isMobile) {
    return (
      <ProjectContainer $mobileBackground={background}>
        <MobileGallery $background={background}>
          <MobileCloseButton
            $color={foreground}
            $reveal={chromeVisible}
            type="button"
            aria-label="Close project"
            onClick={() => navigate('/work')}
          >
            <MobileCloseIcon />
          </MobileCloseButton>

          <MobileScroller
            ref={scrollerRef}
            onScroll={handleMobileScroll}
            aria-label={`${data?.title ?? 'Project'} images`}
          >
            {images.map((img, index) => {
              const src = getSanityImageUrl(img, GALLERY_IMAGE_OPTIONS);
              const srcSet = buildSanityImageSrcSet(img, GALLERY_IMAGE_OPTIONS);

              return (
                <MobileSlide
                  key={img._key}
                  $index={index}
                  $reveal={imagesReady}
                >
                  {src && (
                    <MobileSlideImage
                      src={src}
                      srcSet={srcSet}
                      alt={data?.title ?? ''}
                      loading="eager"
                      decoding="async"
                      draggable={false}
                    />
                  )}
                </MobileSlide>
              );
            })}
          </MobileScroller>

          <MobileCounter $color={foreground} $reveal={chromeVisible}>
            {currentIndex + 1}/{count}
          </MobileCounter>
        </MobileGallery>
      </ProjectContainer>
    );
  }

  return (
    <ProjectContainer $mobileBackground={background}>
      <DesktopScroller
        ref={desktopScrollerRef}
        onMouseEnter={() => setIsHovering(true)}
        onMouseMove={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
        aria-label={`${data?.title ?? 'Project'} images`}
      >
        {images.map((img, index) => {
          const src = getSanityImageUrl(img, GALLERY_IMAGE_OPTIONS);
          const srcSet = buildSanityImageSrcSet(img, GALLERY_IMAGE_OPTIONS);

          return (
            <DesktopSlide key={img._key} $index={index} $reveal={imagesReady}>
              {src && (
                <DesktopSlideImage
                  src={src}
                  srcSet={srcSet}
                  alt={data?.title ?? ''}
                  loading="eager"
                  decoding="async"
                  draggable={false}
                />
              )}
            </DesktopSlide>
          );
        })}
      </DesktopScroller>
    </ProjectContainer>
  );
}
