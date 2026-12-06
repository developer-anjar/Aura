import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/utils/cn';

interface MetricCardProps {
  label: string;
  value: number | string;
  supporting: string;
  icon: React.ReactNode;
  accent?: 'orange' | 'lavender';
  onClick?: () => void;
}

export function MetricCard({
  label,
  value,
  supporting,
  icon,
  accent = 'orange',
  onClick,
}: MetricCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClick}
      className={cn(
        'group rounded-card border bg-aura-card p-4 transition-colors duration-150',
        accent === 'orange'
          ? 'border-aura-orange/25 hover:border-aura-orange/45'
          : 'border-aura-lavender/25 hover:border-aura-lavender/45',
        onClick && 'cursor-pointer'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border',
            accent === 'orange'
              ? 'border-aura-orange/30 bg-aura-orange/10 text-aura-orange'
              : 'border-aura-lavender/30 bg-aura-lavender-bg text-aura-lavender'
          )}
        >
          {icon}
        </div>
        <span className="text-xs font-medium text-aura-text-secondary">
          {label}
        </span>
      </div>

      <div className="mt-3 flex items-baseline justify-between gap-2">
        <div className="text-2xl font-bold tracking-tight text-aura-text">
          {value}
        </div>
        <div
          className={cn(
            'text-[11px] font-medium',
            accent === 'orange' ? 'text-aura-orange' : 'text-aura-lavender'
          )}
        >
          {supporting}
        </div>
      </div>
    </motion.div>
  );
}
