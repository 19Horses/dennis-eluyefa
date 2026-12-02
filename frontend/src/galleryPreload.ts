import {
  getSanityImageUrl,
  IMAGE_WIDTHS,
  type SanityImage,
} from './sanityImage';

const preloadCache = new Map<string, Promise<void>>();

function decodeImage(src: string) {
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

export function preloadImage(src: string) {
  let pending = preloadCache.get(src);
  if (!pending) {
    pending = decodeImage(src);
    preloadCache.set(src, pending);
  }
  return pending;
}

/** The density the browser will pick from the 1x/2x srcSet. */
function galleryDensity() {
  return window.devicePixelRatio >= 1.5 ? 2 : 1;
}

export function galleryPreloadUrl(image: SanityImage): string | undefined {
  return getSanityImageUrl(image, {
    width: Math.round(IMAGE_WIDTHS.gallery * galleryDensity()),
  });
}

type PreloadOptions = {
  /** Resolve once this many leading images are ready; the rest keep loading. */
  waitFor?: number;
  timeoutMs?: number;
};

export function preloadGallery(
  images: SanityImage[],
  { waitFor, timeoutMs }: PreloadOptions = {}
) {
  const urls = images
    .map(galleryPreloadUrl)
    .filter((src): src is string => Boolean(src));
  const loads = urls.map(preloadImage);
  const awaited = waitFor == null ? loads : loads.slice(0, waitFor);
  const ready = Promise.all(awaited).then(() => undefined);
  if (timeoutMs == null) return ready;

  return Promise.race([
    ready,
    new Promise<void>((resolve) => window.setTimeout(resolve, timeoutMs)),
  ]);
}
