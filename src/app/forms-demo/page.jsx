"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { User, Mail, Phone, Lock, MapPin, MessageSquare } from "lucide-react";

// Import enhanced form components
import {
  EnhancedInput,
  EnhancedButton,
  EnhancedSelect,
  EnhancedTextarea,
  validators,
} from "@/components/forms";

export default function FormsDemo() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    country: "",
    message: "",
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [loading, setLoading] = useState(false);

  const countryOptions = [
    { value: "bd", label: "Bangladesh", icon: MapPin },
    { value: "in", label: "India", icon: MapPin },
    { value: "pk", label: "Pakistan", icon: MapPin },
    { value: "us", label: "United States", icon: MapPin },
    { value: "uk", label: "United Kingdom", icon: MapPin },
  ];

  const validateField = (name, value) => {
    switch (name) {
      case "name":
        return validators.required(value) || validators.minLength(2)(value);
      case "email":
        return validators.required(value) || validators.email(value);
      case "phone":
        return validators.phone(value);
      case "password":
        const result = validators.password(value);
        return result.message;
      case "country":
        return validators.required(value, "Please select a country");
      default:
        return null;
    }
  };

  const getPasswordValidation = (password) => {
    if (!password) return [];
    const result = validators.password(password);
    return result.rules || [];
  };

  const handleInputChange = (name, value) => {
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (touched[name]) {
      const error = validateField(name, value);
      setErrors((prev) => ({ ...prev, [name]: error }));
    }
  };

  const handleBlur = (name) => {
    setTouched((prev) => ({ ...prev, [name]: true }));
    const error = validateField(name, formData[name]);
    setErrors((prev) => ({ ...prev, [name]: error }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 2000));

    setLoading(false);
    alert("Form submitted successfully!");
  };

  const getSuccessMessage = (name, value) => {
    if (!value || errors[name]) return null;

    const messages = {
      name: "Valid name",
      email: "Valid email address",
      phone: "Valid phone number",
      password: "Strong password",
      country: "Country selected",
    };

    return messages[name];
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          className="text-center mb-12"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-4">
            Enhanced Form Components
          </h1>
          <p className="text-gray-600 text-lg">
            Beautiful, accessible, and interactive form elements with smooth
            animations
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Form Demo */}
          <motion.div
            className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-8 border border-white/20"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <h2 className="text-2xl font-bold text-gray-800 mb-6">
              Interactive Form
            </h2>

            <form onSubmit={handleSubmit} className="space-y-6">
              <EnhancedInput
                label="Full Name"
                type="text"
                value={formData.name}
                onChange={(e) => handleInputChange("name", e.target.value)}
                onBlur={() => handleBlur("name")}
                placeholder="Enter your full name"
                required
                icon={User}
                error={touched.name ? errors.name : null}
                success={
                  touched.name ? getSuccessMessage("name", formData.name) : null
                }
                hint="Enter your full legal name"
              />

              <EnhancedInput
                label="Email Address"
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange("email", e.target.value)}
                onBlur={() => handleBlur("email")}
                placeholder="Enter your email"
                required
                icon={Mail}
                error={touched.email ? errors.email : null}
                success={
                  touched.email
                    ? getSuccessMessage("email", formData.email)
                    : null
                }
              />

              <EnhancedInput
                label="Phone Number"
                type="tel"
                value={formData.phone}
                onChange={(e) => handleInputChange("phone", e.target.value)}
                onBlur={() => handleBlur("phone")}
                placeholder="Enter your phone number"
                icon={Phone}
                error={touched.phone ? errors.phone : null}
                success={
                  touched.phone
                    ? getSuccessMessage("phone", formData.phone)
                    : null
                }
                hint="Optional: Include country code"
              />

              <EnhancedSelect
                label="Country"
                placeholder="Select your country"
                value={formData.country}
                onChange={(e) => handleInputChange("country", e.target.value)}
                onBlur={() => handleBlur("country")}
                options={countryOptions}
                required
                searchable
                icon={MapPin}
                error={touched.country ? errors.country : null}
                success={
                  touched.country
                    ? getSuccessMessage("country", formData.country)
                    : null
                }
              />

              <EnhancedInput
                label="Password"
                type="password"
                value={formData.password}
                onChange={(e) => handleInputChange("password", e.target.value)}
                onBlur={() => handleBlur("password")}
                placeholder="Create a password"
                required
                icon={Lock}
                showPasswordToggle
                error={touched.password ? errors.password : null}
                success={
                  touched.password
                    ? getSuccessMessage("password", formData.password)
                    : null
                }
                validation={getPasswordValidation(formData.password)}
              />

              <EnhancedTextarea
                label="Message"
                value={formData.message}
                onChange={(e) => handleInputChange("message", e.target.value)}
                placeholder="Tell us about yourself..."
                rows={4}
                autoResize
                maxLength={500}
                showCharCount
                hint="Optional: Share any additional information"
              />

              <div className="flex space-x-4">
                <EnhancedButton
                  type="submit"
                  variant="primary"
                  loading={loading}
                  loadingText="Submitting..."
                  className="flex-1"
                >
                  Submit Form
                </EnhancedButton>

                <EnhancedButton
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setFormData({
                      name: "",
                      email: "",
                      phone: "",
                      password: "",
                      country: "",
                      message: "",
                    });
                    setErrors({});
                    setTouched({});
                  }}
                >
                  Reset
                </EnhancedButton>
              </div>
            </form>
          </motion.div>

          {/* Features List */}
          <motion.div
            className="space-y-6"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-6 border border-white/20">
              <h3 className="text-xl font-bold text-gray-800 mb-4">
                ✨ Enhanced Features
              </h3>
              <ul className="space-y-3 text-gray-600">
                <li className="flex items-center">
                  <span className="w-2 h-2 bg-blue-500 rounded-full mr-3"></span>
                  Real-time validation with smooth animations
                </li>
                <li className="flex items-center">
                  <span className="w-2 h-2 bg-green-500 rounded-full mr-3"></span>
                  Interactive feedback and success states
                </li>
                <li className="flex items-center">
                  <span className="w-2 h-2 bg-purple-500 rounded-full mr-3"></span>
                  Password strength indicators
                </li>
                <li className="flex items-center">
                  <span className="w-2 h-2 bg-orange-500 rounded-full mr-3"></span>
                  Searchable dropdown selections
                </li>
                <li className="flex items-center">
                  <span className="w-2 h-2 bg-red-500 rounded-full mr-3"></span>
                  Auto-resizing textareas
                </li>
                <li className="flex items-center">
                  <span className="w-2 h-2 bg-indigo-500 rounded-full mr-3"></span>
                  Character count and limits
                </li>
              </ul>
            </div>

            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-6 border border-white/20">
              <h3 className="text-xl font-bold text-gray-800 mb-4">
                🎨 Button Variants
              </h3>
              <div className="space-y-3">
                <EnhancedButton variant="primary" fullWidth>
                  Primary Button
                </EnhancedButton>
                <EnhancedButton variant="secondary" fullWidth>
                  Secondary Button
                </EnhancedButton>
                <EnhancedButton variant="ghost" fullWidth>
                  Ghost Button
                </EnhancedButton>
                <EnhancedButton variant="danger" fullWidth>
                  Danger Button
                </EnhancedButton>
                <EnhancedButton variant="success" fullWidth>
                  Success Button
                </EnhancedButton>
                <EnhancedButton variant="warning" fullWidth>
                  Warning Button
                </EnhancedButton>
              </div>
            </div>

            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-6 border border-white/20">
              <h3 className="text-xl font-bold text-gray-800 mb-4">
                🔧 Accessibility
              </h3>
              <ul className="space-y-2 text-gray-600 text-sm">
                <li>• WCAG 2.1 AA compliant</li>
                <li>• Keyboard navigation support</li>
                <li>• Screen reader friendly</li>
                <li>• Focus management</li>
                <li>• High contrast support</li>
              </ul>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
