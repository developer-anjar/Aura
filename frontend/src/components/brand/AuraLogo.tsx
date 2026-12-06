import { cn } from '@/utils/cn';

interface AuraLogoProps {
  className?: string;
  size?: number;
}

/**
 * Minimal geometric A-shaped AURA emblem using orange & lavender planes.
 * Recognizable at small sizes without excessive animation.
 */
export function AuraLogo({ className, size = 32 }: AuraLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('shrink-0', className)}
      aria-label="AURA Logo"
    >
      {/* Left ascending stroke — Orange */}
      <path
        d="M17.2 4.5L5.5 30.5H11.6L19.8 11.2L17.2 4.5Z"
        fill="#FF8A24"
      />
      {/* Right descending stroke — Lavender */}
      <path
        d="M18.8 4.5L30.5 30.5H24.4L16.2 11.2L18.8 4.5Z"
        fill="#B99AFF"
      />
      {/* Central geometric spark crossbar */}
      <path
        d="M12.6 22.8L18 19.6L23.4 22.8L21.8 25.5H14.2L12.6 22.8Z"
        fill="#F5F5F7"
        fillOpacity="0.92"
      />
    </svg>
  );
}

export function SubtleAuraWave({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 640 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="none"
      className={cn('pointer-events-none select-none', className)}
      aria-hidden="true"
    >
      <path
        d="M0 78C92 42 186 98 286 64C386 30 472 86 640 42"
        stroke="#B99AFF"
        strokeOpacity="0.28"
        strokeWidth="1.5"
      />
      <path
        d="M0 94C118 62 214 34 324 72C434 110 536 46 640 68"
        stroke="#FF8A24"
        strokeOpacity="0.3"
        strokeWidth="1.5"
      />
      <path
        d="M0 58C136 92 246 22 362 56C478 90 554 24 640 32"
        stroke="#9B7AEA"
        strokeOpacity="0.16"
        strokeWidth="1"
      />
    </svg>
  );
}
