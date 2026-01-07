"use client";
import { useState, forwardRef, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertCircle, CheckCircle, Info } from "lucide-react";

const EnhancedTextarea = forwardRef(
  (
    {
      label,
      placeholder,
      value,
      onChange,
      onBlur,
      error,
      success,
      hint,
      required = false,
      disabled = false,
      rows = 4,
      maxLength,
      autoResize = false,
      showCharCount = false,
      className = "",
      ...props
    },
    ref
  ) => {
    const [isFocused, setIsFocused] = useState(false);
    const [hasInteracted, setHasInteracted] = useState(false);
    const textareaRef = useRef(null);
    const internalRef = ref || textareaRef;

    const hasValue = value && value.toString().length > 0;
    const showError = error && hasInteracted;
    const showSuccess = success && hasInteracted && !error;
    const charCount = value ? value.toString().length : 0;
    const isOverLimit = maxLength && charCount > maxLength;

    // Auto-resize functionality
    useEffect(() => {
      if (autoResize && internalRef.current) {
        const textarea = internalRef.current;
        textarea.style.height = "auto";
        textarea.style.height = `${textarea.scrollHeight}px`;
      }
    }, [value, autoResize, internalRef]);

    const handleFocus = () => {
      setIsFocused(true);
    };

    const handleBlur = (e) => {
      setIsFocused(false);
      setHasInteracted(true);
      if (onBlur) onBlur(e);
    };

    const handleChange = (e) => {
      if (onChange) onChange(e);
      if (!hasInteracted) setHasInteracted(true);
    };

    const textareaClasses = `
    w-full px-4 py-3 border rounded-lg transition-all duration-200 bg-white resize-none
    ${
      showError
        ? "border-red-500 focus:ring-red-500 focus:border-red-500"
        : showSuccess
        ? "border-green-500 focus:ring-green-500 focus:border-green-500"
        : "border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
    }
    ${disabled ? "bg-gray-50 text-gray-500 cursor-not-allowed" : ""}
    ${
      isOverLimit
        ? "border-red-500 focus:ring-red-500 focus:border-red-500"
        : ""
    }
    ${className}
  `;

    return (
      <div className="space-y-2">
        {/* Label */}
        {label && (
          <motion.label
            className={`block text-sm font-medium transition-colors duration-200 ${
              isFocused || hasValue ? "text-blue-600" : "text-gray-700"
            }`}
            initial={false}
            animate={{
              color: isFocused || hasValue ? "#2563eb" : "#374151",
            }}
          >
            {label}
            {required && <span className="text-red-500 ml-1">*</span>}
          </motion.label>
        )}

        {/* Textarea Container */}
        <div className="relative">
          {/* Textarea Field */}
          <motion.textarea
            ref={internalRef}
            value={value}
            onChange={handleChange}
            onFocus={handleFocus}
            onBlur={handleBlur}
            placeholder={placeholder}
            disabled={disabled}
            rows={autoResize ? 1 : rows}
            maxLength={maxLength}
            className={textareaClasses}
            whileFocus={{ scale: 1.01 }}
            transition={{ duration: 0.2 }}
            {...props}
          />

          {/* Status Icons */}
          <div className="absolute top-3 right-3 flex items-center space-x-2">
            <AnimatePresence>
              {showError && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.2 }}
                >
                  <AlertCircle className="w-5 h-5 text-red-500" />
                </motion.div>
              )}
              {showSuccess && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.2 }}
                >
                  <CheckCircle className="w-5 h-5 text-green-500" />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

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

        {/* Character Count */}
        {(showCharCount || maxLength) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className={`text-right text-sm ${
              isOverLimit ? "text-red-600" : "text-gray-500"
            }`}
          >
            {charCount}
            {maxLength && `/${maxLength}`}
          </motion.div>
        )}

        {/* Error Message */}
        <AnimatePresence>
          {(showError || isOverLimit) && (
            <motion.div
              initial={{ opacity: 0, y: -10, height: 0 }}
              animate={{ opacity: 1, y: 0, height: "auto" }}
              exit={{ opacity: 0, y: -10, height: 0 }}
              transition={{ duration: 0.3 }}
              className="flex items-center space-x-2 text-red-600 text-sm"
            >
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>
                {isOverLimit
                  ? `Character limit exceeded by ${charCount - maxLength}`
                  : error}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Success Message */}
        <AnimatePresence>
          {showSuccess && !isOverLimit && (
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
        {hint && !showError && !showSuccess && !isOverLimit && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center space-x-2 text-gray-500 text-sm"
          >
            <Info className="w-4 h-4 flex-shrink-0" />
            <span>{hint}</span>
          </motion.div>
        )}
      </div>
    );
  }
);

EnhancedTextarea.displayName = "EnhancedTextarea";

export default EnhancedTextarea;
