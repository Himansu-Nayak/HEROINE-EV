import React from 'react';
import manifest from '@/data/image-manifest.json';

const manifestMap = manifest as Record<string, string>;

export function resolveStitchAsset(url: string): string {
  return manifestMap[url] || url;
}

interface StitchImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  priority?: boolean;
}

export function StitchImage({
  src,
  alt,
  priority = false,
  className = '',
  ...props
}: StitchImageProps) {
  const resolved = resolveStitchAsset(src);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={resolved}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding={priority ? 'sync' : 'async'}
      className={className}
      {...props}
    />
  );
}
