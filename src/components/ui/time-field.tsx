import React from 'react';
import { Label } from './label';
import { Input } from './input';
import { cn } from '@/lib/utils';

interface TimeFieldProps {
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  label: string;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  error?: string;
}

export const TimeField = React.forwardRef<HTMLInputElement, TimeFieldProps>(
  ({ value, onChange, required, label, placeholder, className, disabled, error, ...props }, ref) => {
    const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const timeValue = e.target.value;
      onChange(timeValue);
    };

    const formatTimeValue = (timeStr: string) => {
      // Ensure the time is in HH:MM format
      if (!timeStr) return '';
      
      // If it's already in correct format, return as is
      if (/^\d{2}:\d{2}$/.test(timeStr)) {
        return timeStr;
      }
      
      // Try to parse and format
      const time = new Date(`1970-01-01T${timeStr}`);
      if (!isNaN(time.getTime())) {
        return time.toTimeString().slice(0, 5);
      }
      
      return timeStr;
    };

    return (
      <div className="space-y-2">
        <Label 
          htmlFor={`time-${label.replace(/\s+/g, '-').toLowerCase()}`}
          className="block text-white/90 text-sm font-medium"
        >
          {label}
          {required && <span className="text-red-400 ml-1">*</span>}
        </Label>
        
        <Input
          ref={ref}
          id={`time-${label.replace(/\s+/g, '-').toLowerCase()}`}
          type="time"
          value={formatTimeValue(value)}
          onChange={handleTimeChange}
          placeholder={placeholder || "HH:MM"}
          required={required}
          disabled={disabled}
          className={cn(
            "w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white",
            "placeholder:text-white/50 focus:border-white/40 focus:ring-2 focus:ring-white/20",
            "disabled:opacity-50 disabled:cursor-not-allowed",
            error && "border-red-400 focus:border-red-400 focus:ring-red-400/20",
            className
          )}
          {...props}
        />
        
        {error && (
          <p className="text-red-400 text-sm mt-1">{error}</p>
        )}
        
        <p className="text-white/60 text-xs">
          Formato: HH:MM (24 horas)
        </p>
      </div>
    );
  }
);

TimeField.displayName = "TimeField";
