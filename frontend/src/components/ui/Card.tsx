import React from 'react';
import { cn } from '@/utils/cn';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  accent?: 'none' | 'orange' | 'lavender';
}

export function Card({
  className,
  interactive = false,
  accent = 'none',
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-card border border-aura-border bg-aura-card transition-colors duration-150',
        interactive && 'cursor-pointer hover:border-[#3A3A44] hover:bg-[#17171B]',
        accent === 'orange' && 'border-aura-orange/35',
        accent === 'lavender' && 'border-aura-lavender/30',
        className
      )}
      {...props}
    />
  );
}
