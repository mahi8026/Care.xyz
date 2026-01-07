"use client";
import { useState, forwardRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff, AlertCircle, CheckCircle, Info } from "lucide-react";

const EnhancedInput = forwardRef(
  (
    {
      label,
      type = "text",
      placeholder,
      value,
      onChange,
      onBlur,
      error,
      success,
      hint,
      required = false,
      disabled = false,
      icon: Icon,
      showPasswordToggle = false,
      validation,
      className = "",
      ...props
    },
    ref
  ) => {
    const [showPassword, setShowPassword] = useState(false);
    const [isFocused, setIsFocused] = useState(false);
    const [hasInteracted, setHasInteracted] = useState(false);

    const inputType = type === "password" && showPassword ? "text" : type;
    const hasValue = value && value.toString().length > 0;
    const showError = error && hasInteracted;
    const showSuccess = success && hasInteracted && !error;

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

    const inputClasses = `
    w-full px-4 py-3 border rounded-lg transition-all duration-200 bg-white
    ${Icon ? "pl-12" : ""}
    ${showPasswordToggle || showError || showSuccess ? "pr-12" : ""}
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

        {/* Input Container */}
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

          {/* Input Field */}
          <motion.input
            ref={ref}
            type={inputType}
            value={value}
            onChange={handleChange}
            onFocus={handleFocus}
            onBlur={handleBlur}
            placeholder={placeholder}
            disabled={disabled}
            className={inputClasses}
            whileFocus={{ scale: 1.01 }}
            transition={{ duration: 0.2 }}
            {...props}
          />

          {/* Right Icons */}
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center space-x-2">
            {/* Password Toggle */}
            {showPasswordToggle && type === "password" && (
              <motion.button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-gray-400 hover:text-gray-600 transition-colors duration-200"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
              >
                {showPassword ? (
                  <EyeOff className="w-5 h-5" />
                ) : (
                  <Eye className="w-5 h-5" />
                )}
              </motion.button>
            )}

            {/* Status Icons */}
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
            className="flex items-center space-x-2 text-gray-500 text-sm"
          >
            <Info className="w-4 h-4 flex-shrink-0" />
            <span>{hint}</span>
          </motion.div>
        )}

        {/* Validation Indicators */}
        {validation && hasInteracted && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            transition={{ duration: 0.3 }}
            className="space-y-1"
          >
            {validation.map((rule, index) => (
              <motion.div
                key={index}
                className={`flex items-center space-x-2 text-xs ${
                  rule.valid ? "text-green-600" : "text-red-600"
                }`}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <span className="w-3 h-3 flex items-center justify-center">
                  {rule.valid ? "✓" : "✗"}
                </span>
                <span>{rule.message}</span>
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>
    );
  }
);

EnhancedInput.displayName = "EnhancedInput";

export default EnhancedInput;
