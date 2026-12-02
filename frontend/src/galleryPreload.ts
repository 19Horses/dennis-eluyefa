import {
  getSanityImageUrl,
  IMAGE_WIDTHS,
  type SanityImage,
} from './sanityImage';

const GALLERY_DPRS = [1, 2] as const;

export function preloadImage(src: string) {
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

export function galleryPreloadUrls(image: SanityImage): string[] {
  return GALLERY_DPRS.map((dpr) =>
    getSanityImageUrl(image, {
      width: Math.round(IMAGE_WIDTHS.gallery * dpr),
    })
  ).filter((src): src is string => Boolean(src));
}

export function preloadGallery(images: SanityImage[], timeoutMs?: number) {
  const urls = [...new Set(images.flatMap(galleryPreloadUrls))];
  const loaded = Promise.all(urls.map(preloadImage)).then(() => undefined);
  if (timeoutMs == null) return loaded;

  return Promise.race([
    loaded,
    new Promise<void>((resolve) => window.setTimeout(resolve, timeoutMs)),
  ]);
}
