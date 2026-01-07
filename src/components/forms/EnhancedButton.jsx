"use client";
import { forwardRef } from "react";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";

const EnhancedButton = forwardRef(
  (
    {
      children,
      variant = "primary",
      size = "md",
      loading = false,
      disabled = false,
      icon: Icon,
      iconPosition = "left",
      fullWidth = false,
      onClick,
      className = "",
      loadingText,
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    // Base styles
    const baseStyles = `
    inline-flex items-center justify-center font-semibold rounded-lg
    transition-all duration-200 transform focus:outline-none focus:ring-2 focus:ring-offset-2
    ${fullWidth ? "w-full" : ""}
    ${isDisabled ? "cursor-not-allowed" : "cursor-pointer"}
  `;

    // Variant styles
    const variantStyles = {
      primary: `
      bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl
      focus:ring-blue-500 border border-transparent
      ${isDisabled ? "bg-blue-400 hover:bg-blue-400 shadow-md" : ""}
    `,
      secondary: `
      bg-white hover:bg-gray-50 text-blue-600 border-2 border-blue-600
      focus:ring-blue-500 shadow-md hover:shadow-lg
      ${
        isDisabled
          ? "bg-gray-100 text-gray-400 border-gray-300 hover:bg-gray-100"
          : ""
      }
    `,
      ghost: `
      bg-transparent hover:bg-blue-50 text-blue-600 border border-transparent
      focus:ring-blue-500
      ${isDisabled ? "text-gray-400 hover:bg-transparent" : ""}
    `,
      danger: `
      bg-red-600 hover:bg-red-700 text-white shadow-lg hover:shadow-xl
      focus:ring-red-500 border border-transparent
      ${isDisabled ? "bg-red-400 hover:bg-red-400 shadow-md" : ""}
    `,
      success: `
      bg-green-600 hover:bg-green-700 text-white shadow-lg hover:shadow-xl
      focus:ring-green-500 border border-transparent
      ${isDisabled ? "bg-green-400 hover:bg-green-400 shadow-md" : ""}
    `,
      warning: `
      bg-yellow-500 hover:bg-yellow-600 text-white shadow-lg hover:shadow-xl
      focus:ring-yellow-500 border border-transparent
      ${isDisabled ? "bg-yellow-400 hover:bg-yellow-400 shadow-md" : ""}
    `,
    };

    // Size styles
    const sizeStyles = {
      sm: "px-3 py-2 text-sm",
      md: "px-6 py-3 text-base",
      lg: "px-8 py-4 text-lg",
      xl: "px-10 py-5 text-xl",
    };

    const buttonClasses = `${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${className}`;

    const handleClick = (e) => {
      if (!isDisabled && onClick) {
        onClick(e);
      }
    };

    const buttonVariants = {
      initial: { scale: 1 },
      hover: {
        scale: isDisabled ? 1 : 1.05,
        transition: { duration: 0.2 },
      },
      tap: {
        scale: isDisabled ? 1 : 0.95,
        transition: { duration: 0.1 },
      },
    };

    const iconVariants = {
      initial: { rotate: 0 },
      loading: {
        rotate: 360,
        transition: {
          duration: 1,
          repeat: Infinity,
          ease: "linear",
        },
      },
    };

    return (
      <motion.button
        ref={ref}
        className={buttonClasses}
        onClick={handleClick}
        disabled={isDisabled}
        variants={buttonVariants}
        initial="initial"
        whileHover="hover"
        whileTap="tap"
        {...props}
      >
        {/* Loading Spinner */}
        {loading && (
          <motion.div
            variants={iconVariants}
            initial="initial"
            animate="loading"
            className="mr-2"
          >
            <Loader2 className="w-5 h-5" />
          </motion.div>
        )}

        {/* Left Icon */}
        {!loading && Icon && iconPosition === "left" && (
          <motion.div
            className="mr-2"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
          >
            <Icon className="w-5 h-5" />
          </motion.div>
        )}

        {/* Button Text */}
        <motion.span
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
        >
          {loading && loadingText ? loadingText : children}
        </motion.span>

        {/* Right Icon */}
        {!loading && Icon && iconPosition === "right" && (
          <motion.div
            className="ml-2"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
          >
            <Icon className="w-5 h-5" />
          </motion.div>
        )}

        {/* Ripple Effect */}
        <motion.div
          className="absolute inset-0 rounded-lg pointer-events-none overflow-hidden"
          initial={{ opacity: 0 }}
          whileTap={{ opacity: 0.3 }}
          transition={{ duration: 0.1 }}
        >
          <motion.div
            className="absolute inset-0 bg-white rounded-full"
            initial={{ scale: 0, opacity: 0 }}
            whileTap={{ scale: 4, opacity: 0.3 }}
            transition={{ duration: 0.3 }}
          />
        </motion.div>
      </motion.button>
    );
  }
);

EnhancedButton.displayName = "EnhancedButton";

export default EnhancedButton;
