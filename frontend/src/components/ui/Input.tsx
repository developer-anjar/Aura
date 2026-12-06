import * as React from 'react';
import { cn } from '@/utils/cn';

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      'h-10 w-full rounded-btn border border-aura-border bg-aura-input px-3.5 text-sm text-aura-text placeholder:text-aura-text-muted transition-colors focus:border-aura-orange/60 focus:outline-none',
      className
    )}
    {...props}
  />
));
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'w-full rounded-btn border border-aura-border bg-aura-input px-3.5 py-2.5 text-sm text-aura-text placeholder:text-aura-text-muted transition-colors focus:border-aura-orange/60 focus:outline-none',
      className
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export const SelectField = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'h-10 w-full rounded-btn border border-aura-border bg-aura-input px-3 text-sm text-aura-text transition-colors focus:border-aura-orange/60 focus:outline-none',
      className
    )}
    {...props}
  >
    {children}
  </select>
));
SelectField.displayName = 'SelectField';
