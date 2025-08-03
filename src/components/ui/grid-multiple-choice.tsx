import React from 'react';
import { Label } from './label';
import { RadioGroup, RadioGroupItem } from './radio-group';
import { cn } from '@/lib/utils';

interface GridMultipleChoiceProps {
  label: string;
  rows: string[];
  columns: string[];
  value: Record<string, string>;
  onChange: (value: Record<string, string>) => void;
  required?: boolean;
  className?: string;
  description?: string;
  error?: string;
}

export const GridMultipleChoice = React.forwardRef<HTMLDivElement, GridMultipleChoiceProps>(
  ({ label, rows, columns, value, onChange, required, className, description, error, ...props }, ref) => {
    const handleCellChange = (rowIndex: number, columnValue: string) => {
      const newValue = { ...value, [rowIndex]: columnValue };
      onChange(newValue);
    };

    const getRowId = (rowIndex: number) => `grid-row-${rowIndex}`;

    return (
      <div ref={ref} className={cn("space-y-4", className)} {...props}>
        <div>
          <Label className="block text-white/90 text-sm font-medium mb-2">
            {label}
            {required && <span className="text-red-400 ml-1">*</span>}
          </Label>
          
          {description && (
            <p className="text-white/70 text-sm mb-4">{description}</p>
          )}
        </div>
        
        <div className="overflow-x-auto">
          <div className="min-w-full">
            {/* Header */}
            <div className="grid gap-2 mb-4" style={{ gridTemplateColumns: `2fr repeat(${columns.length}, 1fr)` }}>
              <div className="text-white/70 text-sm font-medium p-2">
                Questão
              </div>
              {columns.map((col, idx) => (
                <div key={idx} className="text-center text-white/70 text-sm font-medium p-2">
                  {col}
                </div>
              ))}
            </div>
            
            {/* Rows */}
            <div className="space-y-2">
              {rows.map((row, rowIdx) => (
                <div 
                  key={rowIdx} 
                  className="grid gap-2 items-center py-2 px-1 rounded-lg hover:bg-white/5 transition-colors"
                  style={{ gridTemplateColumns: `2fr repeat(${columns.length}, 1fr)` }}
                >
                  <div className="text-white/90 text-sm p-2">
                    <span className="font-medium text-white/60 mr-2">{rowIdx + 1}.</span>
                    {row}
                  </div>
                  
                  {columns.map((col, colIdx) => (
                    <div key={colIdx} className="flex justify-center p-2">
                      <RadioGroup
                        value={value[rowIdx] || ''}
                        onValueChange={(newValue) => handleCellChange(rowIdx, newValue)}
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem
                            value={col}
                            id={`${getRowId(rowIdx)}-${colIdx}`}
                            className="w-4 h-4 border-white/30 text-blue-400 focus:ring-blue-400/20"
                          />
                          <Label 
                            htmlFor={`${getRowId(rowIdx)}-${colIdx}`}
                            className="sr-only"
                          >
                            {row} - {col}
                          </Label>
                        </div>
                      </RadioGroup>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
        
        {error && (
          <p className="text-red-400 text-sm mt-2">{error}</p>
        )}
        
        {required && (
          <p className="text-white/60 text-xs mt-2">
            * Todas as questões são obrigatórias
          </p>
        )}
      </div>
    );
  }
);

GridMultipleChoice.displayName = "GridMultipleChoice";
