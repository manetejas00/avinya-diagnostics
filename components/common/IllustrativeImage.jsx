'use client';

export default function IllustrativeImage({ src, alt, caption, className = '', priority = false, ratio = '16 / 9' }) {
  return (
    <figure className={`media-figure ${className}`.trim()}>
      <div className="media-figure-img" style={{ aspectRatio: ratio }}>
        <img
          src={src}
          alt={alt}
          width={966}
          height={543}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchpriority={priority ? 'high' : 'auto'}
        />
        <span className="media-illustrative-tag">Illustrative visual</span>
      </div>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}
