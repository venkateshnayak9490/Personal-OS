import type { CSSProperties } from 'react';
import { VIEW, type Painting } from './island';

/** The painted island (a cached image) with its moving bits on a light layer exactly over it. */
export function IslandPicture({
  painting,
  src,
  className,
  style,
}: {
  painting: Painting;
  src: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div className={className} style={style}>
      <img
        alt=""
        src={src}
        width={VIEW.w}
        height={VIEW.h}
        decoding="async"
        draggable={false}
        className="block h-auto w-full select-none"
      />
      <svg
        aria-hidden
        viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
        className="pointer-events-none absolute inset-0 size-full"
        dangerouslySetInnerHTML={{ __html: painting.motion }}
      />
    </div>
  );
}
