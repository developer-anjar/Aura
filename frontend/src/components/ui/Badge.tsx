import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium border transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-aura-card-secondary text-aura-text-secondary border-aura-border',
        orange: 'bg-aura-orange/15 text-aura-orange border-aura-orange/30',
        lavender: 'bg-aura-lavender-bg text-aura-lavender border-aura-lavender/30',
        success: 'bg-aura-success/15 text-aura-success border-aura-success/30',
        warning: 'bg-aura-warning/15 text-aura-warning border-aura-warning/30',
        error: 'bg-aura-error/15 text-aura-error border-aura-error/30',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
