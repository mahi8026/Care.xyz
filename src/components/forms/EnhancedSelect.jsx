"use client";
import { useState, forwardRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronDown,
  Check,
  AlertCircle,
  CheckCircle,
  Search,
} from "lucide-react";

const EnhancedSelect = forwardRef(
  (
    {
      label,
      options = [],
      value,
      onChange,
      onBlur,
      error,
      success,
      hint,
      required = false,
      disabled = false,
      placeholder = "Select an option",
      searchable = false,
      multiple = false,
      icon: Icon,
      className = "",
      ...props
    },
    ref
  ) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [isFocused, setIsFocused] = useState(false);
    const [hasInteracted, setHasInteracted] = useState(false);

    const showError = error && hasInteracted;
    const showSuccess = success && hasInteracted && !error;

    // Filter options based on search term
    const filteredOptions = searchable
      ? options.filter((option) =>
          option.label.toLowerCase().includes(searchTerm.toLowerCase())
        )
      : options;

    // Get selected option(s) display text
    const getDisplayText = () => {
      if (!value) return placeholder;

      if (multiple) {
        if (Array.isArray(value) && value.length > 0) {
          if (value.length === 1) {
            const option = options.find((opt) => opt.value === value[0]);
            return option ? option.label : placeholder;
          }
          return `${value.length} items selected`;
        }
        return placeholder;
      } else {
        const option = options.find((opt) => opt.value === value);
        return option ? option.label : placeholder;
      }
    };

    const handleToggle = () => {
      if (!disabled) {
        setIsOpen(!isOpen);
        setIsFocused(!isOpen);
        if (!hasInteracted) setHasInteracted(true);
      }
    };

    const handleOptionClick = (optionValue) => {
      if (multiple) {
        const currentValues = Array.isArray(value) ? value : [];
        const newValues = currentValues.includes(optionValue)
          ? currentValues.filter((v) => v !== optionValue)
          : [...currentValues, optionValue];

        if (onChange) {
          onChange({
            target: { value: newValues },
          });
        }
      } else {
        if (onChange) {
          onChange({
            target: { value: optionValue },
          });
        }
        setIsOpen(false);
        setIsFocused(false);
      }
    };

    const handleBlur = (e) => {
      // Delay to allow option click to register
      setTimeout(() => {
        setIsOpen(false);
        setIsFocused(false);
        setHasInteracted(true);
        if (onBlur) onBlur(e);
      }, 150);
    };

    const isSelected = (optionValue) => {
      if (multiple) {
        return Array.isArray(value) && value.includes(optionValue);
      }
      return value === optionValue;
    };

    const selectClasses = `
    w-full px-4 py-3 border rounded-lg transition-all duration-200 bg-white cursor-pointer
    ${Icon ? "pl-12" : ""}
    pr-10
    ${
      showError
        ? "border-red-500 focus:ring-red-500 focus:border-red-500"
        : showSuccess
        ? "border-green-500 focus:ring-green-500 focus:border-green-500"
        : "border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
    }
    ${disabled ? "bg-gray-50 text-gray-500 cursor-not-allowed" : ""}
    ${className}
  `;

    return (
      <div className="space-y-2 relative">
        {/* Label */}
        {label && (
          <motion.label
            className={`block text-sm font-medium transition-colors duration-200 ${
              isFocused || value ? "text-blue-600" : "text-gray-700"
            }`}
            initial={false}
            animate={{
              color: isFocused || value ? "#2563eb" : "#374151",
            }}
          >
            {label}
            {required && <span className="text-red-500 ml-1">*</span>}
          </motion.label>
        )}

        {/* Select Container */}
        <div className="relative">
          {/* Left Icon */}
          {Icon && (
            <div className="absolute left-3 top-1/2 transform -translate-y-1/2 z-10">
              <Icon
                className={`w-5 h-5 transition-colors duration-200 ${
                  isFocused ? "text-blue-600" : "text-gray-400"
                }`}
              />
            </div>
          )}

          {/* Select Button */}
          <motion.div
            className={selectClasses}
            onClick={handleToggle}
            onBlur={handleBlur}
            tabIndex={0}
            whileFocus={{ scale: 1.01 }}
            transition={{ duration: 0.2 }}
            {...props}
          >
            <div className="flex items-center justify-between">
              <span className={`truncate ${!value ? "text-gray-500" : ""}`}>
                {getDisplayText()}
              </span>

              <div className="flex items-center space-x-2">
                {/* Status Icons */}
                {showError && <AlertCircle className="w-5 h-5 text-red-500" />}
                {showSuccess && (
                  <CheckCircle className="w-5 h-5 text-green-500" />
                )}

                {/* Dropdown Arrow */}
                <motion.div
                  animate={{ rotate: isOpen ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <ChevronDown className="w-5 h-5 text-gray-400" />
                </motion.div>
              </div>
            </div>
          </motion.div>

          {/* Dropdown Menu */}
          <AnimatePresence>
            {isOpen && (
              <motion.div
                initial={{ opacity: 0, y: -10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-hidden"
              >
                {/* Search Input */}
                {searchable && (
                  <div className="p-3 border-b border-gray-200">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        placeholder="Search options..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                )}

                {/* Options List */}
                <div className="max-h-48 overflow-y-auto">
                  {filteredOptions.length === 0 ? (
                    <div className="px-4 py-3 text-gray-500 text-center">
                      {searchable && searchTerm
                        ? "No options found"
                        : "No options available"}
                    </div>
                  ) : (
                    filteredOptions.map((option, index) => (
                      <motion.div
                        key={option.value}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className={`px-4 py-3 cursor-pointer transition-colors duration-150 flex items-center justify-between ${
                          isSelected(option.value)
                            ? "bg-blue-50 text-blue-600"
                            : "hover:bg-gray-50"
                        }`}
                        onClick={() => handleOptionClick(option.value)}
                      >
                        <div className="flex items-center">
                          {option.icon && (
                            <option.icon className="w-4 h-4 mr-3 text-gray-400" />
                          )}
                          <span className="truncate">{option.label}</span>
                        </div>

                        {isSelected(option.value) && (
                          <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ duration: 0.2 }}
                          >
                            <Check className="w-4 h-4 text-blue-600" />
                          </motion.div>
                        )}
                      </motion.div>
                    ))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Focus Ring Animation */}
          <AnimatePresence>
            {isFocused && (
              <motion.div
                className="absolute inset-0 rounded-lg border-2 border-blue-500 pointer-events-none"
                initial={{ opacity: 0, scale: 1.02 }}
                animate={{ opacity: 0.3, scale: 1 }}
                exit={{ opacity: 0, scale: 1.02 }}
                transition={{ duration: 0.2 }}
              />
            )}
          </AnimatePresence>
        </div>

        {/* Error Message */}
        <AnimatePresence>
          {showError && (
            <motion.div
              initial={{ opacity: 0, y: -10, height: 0 }}
              animate={{ opacity: 1, y: 0, height: "auto" }}
              exit={{ opacity: 0, y: -10, height: 0 }}
              transition={{ duration: 0.3 }}
              className="flex items-center space-x-2 text-red-600 text-sm"
            >
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Success Message */}
        <AnimatePresence>
          {showSuccess && (
            <motion.div
              initial={{ opacity: 0, y: -10, height: 0 }}
              animate={{ opacity: 1, y: 0, height: "auto" }}
              exit={{ opacity: 0, y: -10, height: 0 }}
              transition={{ duration: 0.3 }}
              className="flex items-center space-x-2 text-green-600 text-sm"
            >
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
              <span>{success}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hint */}
        {hint && !showError && !showSuccess && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-gray-500 text-sm"
          >
            {hint}
          </motion.div>
        )}
      </div>
    );
  }
);

EnhancedSelect.displayName = "EnhancedSelect";

export default EnhancedSelect;
