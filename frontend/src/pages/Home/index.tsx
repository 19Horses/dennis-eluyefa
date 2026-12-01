import { useCircleCursor } from '../../hooks/useCircleCursor';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useGetLanding } from '../../queries/useGetLanding';
import {
  buildSanityImageSrcSet,
  getSanityImageUrl,
  IMAGE_WIDTHS,
} from '../../sanityImage';
import { useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router';
import { Loading } from '../../components/Loading';
import { HomeContainer, HomeImage, HomeTitle, ImageOverlay } from './styles';

const HERO_IMAGE_OPTIONS = { width: IMAGE_WIDTHS.hero };

function Home() {
  const { data, isLoading, isError } = useGetLanding();
  // Start with no active image so the first "activation" can animate (fade in).
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isMouseDown, setIsMouseDown] = useState(false);
  const [isMouseOver, setIsMouseOver] = useState(false);

  const images = useMemo(() => {
    return (
      data?.images
        ?.map((img) => {
          const src = getSanityImageUrl(img, HERO_IMAGE_OPTIONS);
          if (!src) return null;
          return {
            src,
            srcSet: buildSanityImageSrcSet(img, HERO_IMAGE_OPTIONS),
          };
        })
        .filter((image): image is { src: string; srcSet: string | undefined } =>
          Boolean(image)
        ) ?? []
    );
  }, [data?.images]);

  useEffect(() => {
    if (images.length === 0) return;
    if (activeIndex !== -1) return;

    // Ensure we paint once with all images at opacity 0, then fade the first in.
    let raf2: number | null = null;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => setActiveIndex(0));
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2 != null) window.cancelAnimationFrame(raf2);
    };
  }, [activeIndex, images.length]);

  useEffect(() => {
    if (images.length <= 1) return;

    const id = window.setInterval(() => {
      if (isMouseDown) return;
      setActiveIndex((i) => (i + 1) % images.length);
    }, 5500);

    return () => window.clearInterval(id);
  }, [images.length, isMouseDown]);

  useCircleCursor(isMouseOver, isMouseDown);

  if (isLoading) {
    return <Loading />;
  }

  if (isError) {
    return <p>Error!</p>;
  }

  return (
    <HomeContainer
      onMouseDown={() => setIsMouseDown(true)}
      onMouseUp={() => setIsMouseDown(false)}
      onMouseLeave={() => setIsMouseDown(false)}
    >
      <HomeTitle>{data?.title}</HomeTitle>
      {images.map((image, idx) => (
        <HomeImage
          key={image.src}
          src={image.src}
          srcSet={image.srcSet}
          alt="Home"
          $isActive={idx === activeIndex}
        />
      ))}
      <ImageOverlay
        onMouseOver={() => setIsMouseOver(true)}
        onMouseLeave={() => setIsMouseOver(false)}
      />
    </HomeContainer>
  );
}

function HomeRoute() {
  const isMobile = useIsMobile();

  if (isMobile) {
    return <Navigate to="/work" replace />;
  }

  return <Home />;
}

export default HomeRoute;
