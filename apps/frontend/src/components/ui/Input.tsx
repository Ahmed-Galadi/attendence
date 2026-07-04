import { InputHTMLAttributes, forwardRef } from 'react';
import { cn } from '../../lib/utils';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, id, ...props }, ref) => (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-gray-700">
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error && id ? `${id}-error` : undefined}
        className={cn(
          'block w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 shadow-sm',
          'placeholder-gray-400 transition-colors',
          'focus:border-primary-500 focus:outline-none focus:ring-4 focus:ring-primary-500/10',
          error && 'border-red-400 focus:border-red-500 focus:ring-red-500/10',
          className
        )}
        {...props}
      />
      {error && (
        <p id={id ? `${id}-error` : undefined} className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  )
);
Input.displayName = 'Input';
