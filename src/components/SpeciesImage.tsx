"use client";

import { useState } from "react";

interface SpeciesImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
}

export function SpeciesImage({ src, alt, className = "h-16 w-16 rounded-xl object-cover" }: SpeciesImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const resolvedSrc = !src || failedSrc === src ? "/icon.svg" : src;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={resolvedSrc}
      alt={alt}
      loading="lazy"
      onError={() => {
        if (src) setFailedSrc(src);
      }}
      className={`${className} bg-[#E8F5E9]`}
    />
  );
}
