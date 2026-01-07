// Form validation utilities
import { useState } from "react";

export const validators = {
  required: (value, message = "This field is required") => {
    if (!value || (typeof value === "string" && value.trim() === "")) {
      return message;
    }
    return null;
  },

  email: (value, message = "Please enter a valid email address") => {
    if (!value) return null;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) {
      return message;
    }
    return null;
  },

  minLength: (min, message) => (value) => {
    if (!value) return null;
    if (value.length < min) {
      return message || `Must be at least ${min} characters`;
    }
    return null;
  },

  maxLength: (max, message) => (value) => {
    if (!value) return null;
    if (value.length > max) {
      return message || `Must be no more than ${max} characters`;
    }
    return null;
  },

  pattern:
    (regex, message = "Invalid format") =>
    (value) => {
      if (!value) return null;
      if (!regex.test(value)) {
        return message;
      }
      return null;
    },

  phone: (value, message = "Please enter a valid phone number") => {
    if (!value) return null;
    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
    if (!phoneRegex.test(value.replace(/[\s\-\(\)]/g, ""))) {
      return message;
    }
    return null;
  },

  nid: (value, message = "Please enter a valid NID number") => {
    if (!value) return null;
    const nidRegex = /^\d{10}$|^\d{13}$|^\d{17}$/;
    if (!nidRegex.test(value)) {
      return message;
    }
    return null;
  },

  password: (value) => {
    if (!value) return null;

    const rules = [
      {
        valid: value.length >= 6,
        message: "At least 6 characters",
      },
      {
        valid: /[A-Z]/.test(value),
        message: "One uppercase letter",
      },
      {
        valid: /[a-z]/.test(value),
        message: "One lowercase letter",
      },
    ];

    const hasErrors = rules.some((rule) => !rule.valid);

    return {
      isValid: !hasErrors,
      rules,
      message: hasErrors ? "Password does not meet requirements" : null,
    };
  },

  confirmPassword:
    (password) =>
    (value, message = "Passwords do not match") => {
      if (!value) return null;
      if (value !== password) {
        return message;
      }
      return null;
    },

  number: (value, message = "Please enter a valid number") => {
    if (!value) return null;
    if (isNaN(value) || isNaN(parseFloat(value))) {
      return message;
    }
    return null;
  },

  min: (min, message) => (value) => {
    if (!value) return null;
    const num = parseFloat(value);
    if (isNaN(num) || num < min) {
      return message || `Must be at least ${min}`;
    }
    return null;
  },

  max: (max, message) => (value) => {
    if (!value) return null;
    const num = parseFloat(value);
    if (isNaN(num) || num > max) {
      return message || `Must be no more than ${max}`;
    }
    return null;
  },

  url: (value, message = "Please enter a valid URL") => {
    if (!value) return null;
    try {
      new URL(value);
      return null;
    } catch {
      return message;
    }
  },
};

// Validation rule composer
export const createValidationRules = (rules) => {
  return (value) => {
    for (const rule of rules) {
      const error = typeof rule === "function" ? rule(value) : rule;
      if (error) {
        return error;
      }
    }
    return null;
  };
};

// Form validation hook
export const useFormValidation = (initialValues = {}, validationRules = {}) => {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const validateField = (name, value) => {
    const rules = validationRules[name];
    if (!rules) return null;

    if (Array.isArray(rules)) {
      for (const rule of rules) {
        const error = typeof rule === "function" ? rule(value) : rule;
        if (error) return error;
      }
    } else if (typeof rules === "function") {
      return rules(value);
    }

    return null;
  };

  const validateForm = () => {
    const newErrors = {};
    let isValid = true;

    Object.keys(validationRules).forEach((name) => {
      const error = validateField(name, values[name]);
      if (error) {
        newErrors[name] = error;
        isValid = false;
      }
    });

    setErrors(newErrors);
    return isValid;
  };

  const handleChange = (name, value) => {
    setValues((prev) => ({ ...prev, [name]: value }));

    // Validate field if it has been touched
    if (touched[name]) {
      const error = validateField(name, value);
      setErrors((prev) => ({ ...prev, [name]: error }));
    }
  };

  const handleBlur = (name) => {
    setTouched((prev) => ({ ...prev, [name]: true }));

    // Validate field on blur
    const error = validateField(name, values[name]);
    setErrors((prev) => ({ ...prev, [name]: error }));
  };

  const reset = (newValues = initialValues) => {
    setValues(newValues);
    setErrors({});
    setTouched({});
  };

  return {
    values,
    errors,
    touched,
    handleChange,
    handleBlur,
    validateForm,
    reset,
    isValid: Object.keys(errors).length === 0,
  };
};

// Common validation rule sets
export const commonRules = {
  email: [validators.required, validators.email],
  password: [validators.required, validators.password],
  name: [validators.required, validators.minLength(2)],
  phone: [validators.required, validators.phone],
  nid: [validators.required, validators.nid],
  required: [validators.required],
  optionalEmail: [validators.email],
  url: [validators.url],
};

// Form field state helpers
export const getFieldProps = (
  name,
  { values, errors, touched, handleChange, handleBlur }
) => ({
  value: values[name] || "",
  onChange: (e) => handleChange(name, e.target.value),
  onBlur: () => handleBlur(name),
  error: touched[name] ? errors[name] : null,
});

// Success message helpers
export const getSuccessMessage = (name, value) => {
  if (!value) return null;

  const messages = {
    email: "Valid email address",
    password: "Strong password",
    name: "Valid name",
    phone: "Valid phone number",
    nid: "Valid NID number",
  };

  return messages[name] || "Valid input";
};
