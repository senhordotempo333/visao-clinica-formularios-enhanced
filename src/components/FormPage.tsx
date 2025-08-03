
import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import { TimeField } from "./ui/time-field";
import { GridMultipleChoice } from "./ui/grid-multiple-choice";

interface FormField {
  field_order: number;
  field_type: string;
  label: string;
  required?: boolean;
  placeholder?: string;
  options?: any; // JSON field containing options for radio/select/checkbox
  validation?: any; // JSON field containing validation rules
  grid_options?: any; // JSON field containing grid configuration
  description?: string; // Field description for clinical context
}

interface PageData {
  page_number: number;
  title: string;
  description: string;
  fields: FormField[];
}

interface FormPageProps {
  pageData: PageData;
  formData: Record<string, any>;
  onDataChange: (data: Record<string, any>) => void;
  isCompleted?: boolean;
}

export const FormPage = ({ pageData, formData, onDataChange, isCompleted }: FormPageProps) => {
  const [localData, setLocalData] = useState<Record<string, any>>({});

  useEffect(() => {
    // Initialize local data with existing form data for this page
    const pageKey = `page_${pageData.page_number}`;
    setLocalData(formData[pageKey] || {});
  }, [pageData.page_number, formData]);

  const handleFieldChange = (fieldOrder: number, value: any) => {
    const newLocalData = { ...localData, [`field_${fieldOrder}`]: value };
    setLocalData(newLocalData);
    
    // Update parent form data
    const pageKey = `page_${pageData.page_number}`;
    onDataChange({
      ...formData,
      [pageKey]: newLocalData
    });
  };

  // Helper function to parse options from the database
  const parseOptions = (options: any): string[] => {
    if (!options) return [];
    
    try {
      // If it's already an array, return it
      if (Array.isArray(options)) return options;
      
      // If it's a JSON string, parse it
      if (typeof options === 'string') {
        const parsed = JSON.parse(options);
        return Array.isArray(parsed) ? parsed : [];
      }
      
      // If it's an object with an options property
      if (options.options && Array.isArray(options.options)) {
        return options.options;
      }
      
      return [];
    } catch (error) {
      console.error('Error parsing field options:', error);
      return [];
    }
  };

  const renderField = (field: FormField) => {
    const fieldKey = `field_${field.field_order}`;
    const value = localData[fieldKey] || '';

    const baseClasses = "w-full px-3 md:px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 transition-all text-sm md:text-base";

    switch (field.field_type) {
      case 'section_header':
        return (
          <motion.div
            key={field.field_order}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: field.field_order * 0.1 }}
            className="text-center mb-8"
          >
            <h2 className="text-3xl font-bold text-white mb-2">{field.label}</h2>
            <p className="text-blue-200/80 text-lg">{field.placeholder}</p>
          </motion.div>
        );

      case 'text':
        return (
          <motion.div
            key={field.field_order}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: field.field_order * 0.1 }}
            className="space-y-2"
          >
            <label className="block text-white/90 text-sm md:text-base font-medium">
              {field.label}
              {field.required && <span className="text-red-400 ml-1">*</span>}
            </label>
            <input
              type="text"
              value={value}
              onChange={(e) => handleFieldChange(field.field_order, e.target.value)}
              className={baseClasses}
              placeholder={field.placeholder}
              required={field.required}
            />
          </motion.div>
        );

      case 'number':
        return (
          <motion.div
            key={field.field_order}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: field.field_order * 0.1 }}
            className="space-y-2"
          >
            <label className="block text-white/90 text-sm font-medium">
              {field.label}
              {field.required && <span className="text-red-400 ml-1">*</span>}
            </label>
            <input
              type="number"
              value={value}
              onChange={(e) => handleFieldChange(field.field_order, e.target.value)}
              className={baseClasses}
              placeholder={field.placeholder}
              required={field.required}
            />
          </motion.div>
        );

      case 'textarea':
        return (
          <motion.div
            key={field.field_order}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: field.field_order * 0.1 }}
            className="space-y-2"
          >
            <label className="block text-white/90 text-sm font-medium">
              {field.label}
              {field.required && <span className="text-red-400 ml-1">*</span>}
            </label>
            <textarea
              value={value}
              onChange={(e) => handleFieldChange(field.field_order, e.target.value)}
              className={`${baseClasses} min-h-[100px] resize-y`}
              placeholder={field.placeholder}
              required={field.required}
              rows={4}
            />
          </motion.div>
        );

      case 'date':
        return (
          <motion.div
            key={field.field_order}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: field.field_order * 0.1 }}
            className="space-y-2"
          >
            <label className="block text-white/90 text-sm font-medium">
              {field.label}
              {field.required && <span className="text-red-400 ml-1">*</span>}
            </label>
            <input
              type="date"
              value={value}
              onChange={(e) => handleFieldChange(field.field_order, e.target.value)}
              className={baseClasses}
              required={field.required}
            />
          </motion.div>
        );

      case 'radio':
        const radioOptions = parseOptions(field.options);
        return (
          <motion.div
            key={field.field_order}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: field.field_order * 0.1 }}
            className="space-y-3"
          >
            <label className="block text-white/90 text-sm md:text-base font-medium">
              {field.label}
              {field.required && <span className="text-red-400 ml-1">*</span>}
            </label>
            <div className="space-y-2">
              {radioOptions.map((option, index) => (
                <label key={index} className="flex items-center space-x-3 cursor-pointer">
                  <input
                    type="radio"
                    name={`field_${field.field_order}`}
                    value={option}
                    checked={value === option}
                    onChange={(e) => handleFieldChange(field.field_order, e.target.value)}
                    className="w-4 h-4 text-blue-400 bg-white/10 border-white/20 focus:ring-blue-400 focus:ring-2"
                    required={field.required}
                  />
                  <span className="text-white/90 text-sm md:text-base">{option}</span>
                </label>
              ))}
            </div>
          </motion.div>
        );

      case 'select':
        const selectOptions = parseOptions(field.options);
        return (
          <motion.div
            key={field.field_order}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: field.field_order * 0.1 }}
            className="space-y-2"
          >
            <label className="block text-white/90 text-sm md:text-base font-medium">
              {field.label}
              {field.required && <span className="text-red-400 ml-1">*</span>}
            </label>
            <select
              value={value}
              onChange={(e) => handleFieldChange(field.field_order, e.target.value)}
              className={baseClasses}
              required={field.required}
            >
              <option value="">{field.placeholder || "Selecione uma opção"}</option>
              {selectOptions.map((option, index) => (
                <option key={index} value={option} className="bg-slate-800 text-white">
                  {option}
                </option>
              ))}
            </select>
          </motion.div>
        );

      case 'checkbox':
        const checkboxOptions = parseOptions(field.options);
        const selectedValues = Array.isArray(value) ? value : (value ? [value] : []);
        
        return (
          <motion.div
            key={field.field_order}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: field.field_order * 0.1 }}
            className="space-y-3"
          >
            <label className="block text-white/90 text-sm md:text-base font-medium">
              {field.label}
              {field.required && <span className="text-red-400 ml-1">*</span>}
            </label>
            <div className="space-y-2">
              {checkboxOptions.map((option, index) => (
                <label key={index} className="flex items-center space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    value={option}
                    checked={selectedValues.includes(option)}
                    onChange={(e) => {
                      const newValues = e.target.checked
                        ? [...selectedValues, option]
                        : selectedValues.filter(v => v !== option);
                      handleFieldChange(field.field_order, newValues);
                    }}
                    className="w-4 h-4 text-blue-400 bg-white/10 border-white/20 focus:ring-blue-400 focus:ring-2 rounded"
                  />
                  <span className="text-white/90 text-sm md:text-base">{option}</span>
                </label>
              ))}
            </div>
          </motion.div>
        );

      case 'time':
        return (
          <motion.div
            key={field.field_order}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: field.field_order * 0.1 }}
          >
            <TimeField
              label={field.label}
              value={value}
              onChange={(newValue) => handleFieldChange(field.field_order, newValue)}
              required={field.required}
              placeholder={field.placeholder}
            />
          </motion.div>
        );

      case 'grid_multiple_choice':
        const gridOptions = field.grid_options || {};
        const rows = gridOptions.rows || [];
        const columns = gridOptions.columns || [];

        return (
          <motion.div
            key={field.field_order}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: field.field_order * 0.1 }}
          >
            <GridMultipleChoice
              label={field.label}
              rows={rows}
              columns={columns}
              value={value || {}}
              onChange={(newValue) => handleFieldChange(field.field_order, newValue)}
              required={field.required}
              description={field.description}
            />
          </motion.div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-black/40 backdrop-blur-xl rounded-2xl p-6 md:p-8 border border-white/10 shadow-2xl"
      >
        {/* Page completion indicator */}
        {isCompleted && (
          <div className="mb-6 p-3 bg-green-500/20 border border-green-500/30 rounded-xl text-center">
            <span className="text-green-200 font-medium">
              ✓ Página completada
            </span>
          </div>
        )}

        {/* Form fields */}
        <div className="space-y-4 md:space-y-6">
          {pageData.fields.map((field) => renderField(field))}
        </div>

        {/* Page info */}
        <div className="mt-6 md:mt-8 pt-4 md:pt-6 border-t border-white/10 text-center">
          <p className="text-white/50 text-xs md:text-sm">
            {pageData.description}
          </p>
        </div>
      </motion.div>
    </div>
  );
};
