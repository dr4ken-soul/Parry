import Image from 'next/image';
import logo from '@/assets/parry-logo.png';

export default function Brand({ priority = false }: { priority?: boolean }) {
  return (
    <Image
      src={logo}
      alt="Parry"
      priority={priority}
      className="h-8 w-auto max-w-[160px] object-contain"
      sizes="(max-width: 768px) 36px, 48px"
    />
  );
}
