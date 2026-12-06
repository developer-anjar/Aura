import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-btn text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aura-orange/60 disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary:
          'bg-aura-orange text-[#0B0B0D] font-semibold hover:bg-aura-orange-hover',
        secondary:
          'bg-aura-card-secondary text-aura-text border border-aura-border hover:border-[#3A3A44] hover:bg-[#222229]',
        lavender:
          'bg-aura-lavender-bg text-aura-lavender border border-aura-lavender/30 hover:border-aura-lavender/60 hover:bg-[#2C233D]',
        ghost:
          'text-aura-text-secondary hover:text-aura-text hover:bg-aura-card-secondary',
        outline:
          'border border-aura-border bg-transparent text-aura-text hover:bg-aura-card-secondary',
        danger:
          'bg-aura-error/15 text-aura-error border border-aura-error/30 hover:bg-aura-error/25',
      },
      size: {
        sm: 'h-8 px-3 text-xs',
        md: 'h-9 px-4 text-sm',
        lg: 'h-10 px-5 text-sm',
        icon: 'h-9 w-9 p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
