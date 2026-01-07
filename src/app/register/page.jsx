"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FaGoogle } from "react-icons/fa";
import { User, Mail, CreditCard, Phone, Lock } from "lucide-react";
import Swal from "sweetalert2";
import { motion } from "framer-motion";

// Import enhanced form components
import EnhancedInput from "@/components/forms/EnhancedInput";
import EnhancedButton from "@/components/forms/EnhancedButton";
import { validators } from "@/lib/form-validation";

export default function RegisterPage() {
  const router = useRouter();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    nidNo: "",
    contact: "",
    password: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // Validation functions
  const validateField = (name, value) => {
    switch (name) {
      case "name":
        return validators.required(value) || validators.minLength(2)(value);
      case "email":
        return validators.required(value) || validators.email(value);
      case "nidNo":
        return validators.required(value) || validators.nid(value);
      case "contact":
        return validators.required(value) || validators.phone(value);
      case "password":
        const passwordResult = validators.password(value);
        return passwordResult.message;
      case "confirmPassword":
        return (
          validators.required(value) ||
          validators.confirmPassword(formData.password)(value)
        );
      default:
        return null;
    }
  };

  const getPasswordValidation = (password) => {
    if (!password) return [];
    const result = validators.password(password);
    return result.rules || [];
  };

  const getSuccessMessage = (name, value) => {
    if (!value || errors[name]) return null;

    const messages = {
      name: "Valid name",
      email: "Valid email address",
      nidNo: "Valid NID number",
      contact: "Valid phone number",
      password: "Strong password",
      confirmPassword: "Passwords match",
    };

    return messages[name];
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    // Validate all fields
    const newErrors = {};
    Object.keys(formData).forEach((name) => {
      const error = validateField(name, formData[name]);
      if (error) newErrors[name] = error;
    });

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setTouched(
        Object.keys(formData).reduce(
          (acc, key) => ({ ...acc, [key]: true }),
          {}
        )
      );
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (response.ok) {
        Swal.fire({
          title: "Registration Successful!",
          text: "Your account has been created. Please sign in.",
          icon: "success",
          confirmButtonText: "Sign In Now",
        }).then(() => {
          router.push("/login");
        });
      } else {
        Swal.fire({
          title: "Registration Failed",
          text: data.error || "Something went wrong. Please try again.",
          icon: "error",
          confirmButtonText: "Try Again",
        });
      }
    } catch (error) {
      console.error("Registration error:", error);
      Swal.fire({
        title: "Error",
        text: "Something went wrong. Please try again.",
        icon: "error",
        confirmButtonText: "OK",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      await signIn("google", { callbackUrl: "/" });
    } catch (error) {
      console.error("Google sign in error:", error);
    }
  };

  const handleInputChange = (name, value) => {
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Validate field if it has been touched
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full">
        {/* Header */}
        <motion.div
          className="text-center mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2">
            Join Care.xyz
          </h1>
          <p className="text-gray-600">
            Create your account to book care services
          </p>
        </motion.div>

        {/* Registration Form */}
        <motion.div
          className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-8 border border-white/20"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Name */}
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

            {/* Email */}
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
              hint="We'll use this for account verification and notifications"
            />

            {/* NID and Contact */}
            <div className="grid grid-cols-2 gap-4">
              <EnhancedInput
                label="NID Number"
                type="text"
                value={formData.nidNo}
                onChange={(e) => handleInputChange("nidNo", e.target.value)}
                onBlur={() => handleBlur("nidNo")}
                placeholder="NID number"
                required
                icon={CreditCard}
                error={touched.nidNo ? errors.nidNo : null}
                success={
                  touched.nidNo
                    ? getSuccessMessage("nidNo", formData.nidNo)
                    : null
                }
              />

              <EnhancedInput
                label="Contact"
                type="tel"
                value={formData.contact}
                onChange={(e) => handleInputChange("contact", e.target.value)}
                onBlur={() => handleBlur("contact")}
                placeholder="Phone number"
                required
                icon={Phone}
                error={touched.contact ? errors.contact : null}
                success={
                  touched.contact
                    ? getSuccessMessage("contact", formData.contact)
                    : null
                }
              />
            </div>

            {/* Password */}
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

            {/* Confirm Password */}
            <EnhancedInput
              label="Confirm Password"
              type="password"
              value={formData.confirmPassword}
              onChange={(e) =>
                handleInputChange("confirmPassword", e.target.value)
              }
              onBlur={() => handleBlur("confirmPassword")}
              placeholder="Confirm your password"
              required
              icon={Lock}
              showPasswordToggle
              error={touched.confirmPassword ? errors.confirmPassword : null}
              success={
                touched.confirmPassword
                  ? getSuccessMessage(
                      "confirmPassword",
                      formData.confirmPassword
                    )
                  : null
              }
            />

            {/* Submit Button */}
            <EnhancedButton
              type="submit"
              variant="primary"
              fullWidth
              loading={loading}
              loadingText="Creating Account..."
              disabled={
                loading || Object.keys(errors).some((key) => errors[key])
              }
            >
              Create Account
            </EnhancedButton>
          </form>

          {/* Divider */}
          <div className="divider my-6">OR</div>

          {/* Google Sign In */}
          <EnhancedButton
            variant="secondary"
            fullWidth
            onClick={handleGoogleSignIn}
            icon={FaGoogle}
          >
            Continue with Google
          </EnhancedButton>

          {/* Links */}
          <div className="text-center mt-6">
            <p className="text-sm text-gray-600">
              Already have an account?{" "}
              <Link
                href="/login"
                className="text-blue-600 hover:text-blue-700 font-medium transition-colors duration-200"
              >
                Sign in here
              </Link>
            </p>
          </div>
        </motion.div>

        {/* Footer */}
        <motion.div
          className="text-center mt-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.4 }}
        >
          <p className="text-sm text-gray-500">
            By creating an account, you agree to our{" "}
            <Link
              href="/terms"
              className="text-blue-600 hover:text-blue-700 transition-colors duration-200"
            >
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy"
              className="text-blue-600 hover:text-blue-700 transition-colors duration-200"
            >
              Privacy Policy
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
