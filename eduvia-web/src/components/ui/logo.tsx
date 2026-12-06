import Image from 'next/image';

interface LogoProps {
  iconClassName?: string;
  textClassName?: string;
  showText?: boolean;
  alt?: string;
}

export function Logo({
  iconClassName = 'h-8 w-8 rounded-lg',
  textClassName,
  showText = true,
  alt = 'EduVia',
}: LogoProps) {
  return (
    <>
      <Image
        src="/favicon.ico"
        alt={alt}
        width={32}
        height={32}
        unoptimized
        priority
        className={iconClassName}
      />
      {showText && <span className={textClassName}>EduVia</span>}
    </>
  );
}

export default Logo;