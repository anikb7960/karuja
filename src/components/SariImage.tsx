import { useEffect, useState } from 'react';

interface SariImageProps {
  src: string;
  alt: string;
  colorHex?: string;
  accentHex?: string;
  label?: string;
  className?: string;
}

export function SariImage({
  src,
  alt,
  colorHex = '#7A232E',
  accentHex = '#C79F56',
  label,
  className = 'w-full h-full object-cover object-top',
}: SariImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center p-6 text-center select-none"
        style={{
          background: `linear-gradient(145deg, ${colorHex} 0%, #1F1D1B 100%)`,
        }}
      >
        <div
          className="w-16 h-16 mb-3 border opacity-75"
          style={{ borderColor: accentHex }}
          aria-hidden="true"
        />
        <span className="font-serif text-lg text-[#FAF9F7] tracking-wide">
          {label || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
