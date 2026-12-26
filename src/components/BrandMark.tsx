import brandLogoImg from '../assets/images/karuja_artisan_logo_1798268459883.jpg';

export const BRAND_NAME = 'KARUJA SAREE EMPORIUM';
export const BRAND_LOGO_URL = brandLogoImg;

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function BrandLogo({ size = 'sm', className = '' }: BrandLogoProps) {
  const sizeClass =
    size === 'lg'
      ? 'w-44 h-28'
      : size === 'md'
        ? 'w-20 h-12'
        : 'w-[58px] h-9 md:w-16 md:h-10';

  return (
    <span
      className={`inline-flex items-center justify-center overflow-hidden shrink-0 ${sizeClass} ${className}`}
    >
      <img
        src={BRAND_LOGO_URL}
        alt="KARUJA SAREE EMPORIUM handcrafted logo"
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover object-center scale-[1.14] mix-blend-multiply select-none"
      />
    </span>
  );
}
