"use client";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import divisions from "@/lib/data/division.json";
import Swal from "sweetalert2";
import {
  Clock,
  MapPin,
  CreditCard,
  CheckCircle,
  ArrowRight,
  ArrowLeft,
  Calendar,
  User,
  Home,
  DollarSign,
} from "lucide-react";

export default function BookingForm({ service }) {
  const { data: session } = useSession();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);

  const [formData, setFormData] = useState({
    duration: service.minDuration,
    division: "",
    district: "",
    city: "",
    area: "",
    address: "",
    specialInstructions: "",
  });

  // Calculate total cost based on duration and hourly rate
  const totalCost = formData.duration * service.hourlyRate;

  const steps = [
    { id: 1, title: "Duration", icon: Clock },
    { id: 2, title: "Location", icon: MapPin },
    { id: 3, title: "Details", icon: User },
    { id: 4, title: "Confirmation", icon: CheckCircle },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!session) {
      Swal.fire({
        title: "Login Required",
        text: "Please login to book a service",
        icon: "warning",
        confirmButtonText: "Login Now",
      }).then(() => {
        router.push("/login");
      });
      return;
    }

    setLoading(true);

    try {
      const bookingData = {
        serviceId: service.id,
        serviceName: service.title,
        userEmail: session.user.email,
        userName: session.user.name,
        duration: formData.duration,
        location: {
          division: formData.division,
          district: formData.district,
          city: formData.city,
          area: formData.area,
          address: formData.address,
        },
        specialInstructions: formData.specialInstructions,
        totalCost,
        hourlyRate: service.hourlyRate,
        status: "Pending",
        createdAt: new Date().toISOString(),
      };

      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(bookingData),
      });

      if (response.ok) {
        const result = await response.json();

        Swal.fire({
          title: "Booking Confirmed!",
          text: "Your booking has been submitted successfully. You will receive a confirmation email shortly.",
          icon: "success",
          confirmButtonText: "View My Bookings",
        }).then(() => {
          router.push("/my-bookings");
        });
      } else {
        throw new Error("Failed to create booking");
      }
    } catch (error) {
      console.error("Booking error:", error);
      Swal.fire({
        title: "Booking Failed",
        text: "There was an error processing your booking. Please try again.",
        icon: "error",
        confirmButtonText: "Try Again",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const nextStep = () => {
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return (
          formData.duration >= service.minDuration &&
          formData.duration <= service.maxDuration
        );
      case 2:
        return (
          formData.division &&
          formData.district &&
          formData.city &&
          formData.area
        );
      case 3:
        return formData.address.trim().length > 0;
      default:
        return true;
    }
  };

  const stepVariants = {
    hidden: { opacity: 0, x: 50 },
    visible: {
      opacity: 1,
      x: 0,
      transition: { duration: 0.5, ease: "easeOut" },
    },
    exit: {
      opacity: 0,
      x: -50,
      transition: { duration: 0.3 },
    },
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* Progress Steps */}
      <div className="mb-12">
        <div className="flex items-center justify-between">
          {steps.map((step, index) => (
            <div key={step.id} className="flex items-center">
              <motion.div
                className={`flex items-center justify-center w-12 h-12 rounded-full border-2 transition-all duration-300 ${
                  currentStep >= step.id
                    ? "bg-blue-600 border-blue-600 text-white"
                    : "bg-white border-gray-300 text-gray-400"
                }`}
                whileHover={{ scale: 1.05 }}
              >
                <step.icon className="w-5 h-5" />
              </motion.div>
              <div className="ml-3 hidden sm:block">
                <div
                  className={`text-sm font-medium ${
                    currentStep >= step.id ? "text-blue-600" : "text-gray-400"
                  }`}
                >
                  Step {step.id}
                </div>
                <div
                  className={`text-xs ${
                    currentStep >= step.id ? "text-gray-900" : "text-gray-400"
                  }`}
                >
                  {step.title}
                </div>
              </div>
              {index < steps.length - 1 && (
                <div
                  className={`w-16 h-0.5 mx-4 ${
                    currentStep > step.id ? "bg-blue-600" : "bg-gray-300"
                  }`}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Form Steps */}
        <div className="lg:col-span-2">
          <div className="card p-8">
            <AnimatePresence mode="wait">
              {/* Step 1: Duration */}
              {currentStep === 1 && (
                <motion.div
                  key="step1"
                  variants={stepVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                >
                  <h3 className="text-h3 text-gray-900 mb-6 flex items-center">
                    <Clock className="w-6 h-6 mr-3 text-blue-600" />
                    Select Duration
                  </h3>

                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-3">
                        How many hours do you need care? *
                      </label>
                      <div className="relative">
                        <input
                          type="range"
                          min={service.minDuration}
                          max={service.maxDuration}
                          value={formData.duration}
                          onChange={(e) =>
                            handleInputChange(
                              "duration",
                              parseInt(e.target.value)
                            )
                          }
                          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
                        />
                        <div className="flex justify-between text-sm text-gray-500 mt-2">
                          <span>{service.minDuration}h</span>
                          <span>{service.maxDuration}h</span>
                        </div>
                      </div>
                      <div className="mt-4 text-center">
                        <div className="text-h2 text-blue-600 font-bold">
                          {formData.duration} hours
                        </div>
                        <div className="text-body text-gray-600">
                          Selected duration
                        </div>
                      </div>
                    </div>

                    <div className="bg-blue-50 p-4 rounded-lg">
                      <h4 className="font-semibold text-blue-900 mb-2">
                        Duration Guidelines:
                      </h4>
                      <ul className="text-sm text-blue-800 space-y-1">
                        <li>• Minimum booking: {service.minDuration} hours</li>
                        <li>• Maximum booking: {service.maxDuration} hours</li>
                        <li>• Extended care available upon request</li>
                      </ul>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Step 2: Location */}
              {currentStep === 2 && (
                <motion.div
                  key="step2"
                  variants={stepVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                >
                  <h3 className="text-h3 text-gray-900 mb-6 flex items-center">
                    <MapPin className="w-6 h-6 mr-3 text-blue-600" />
                    Service Location
                  </h3>

                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Division *
                      </label>
                      <select
                        value={formData.division}
                        onChange={(e) =>
                          handleInputChange("division", e.target.value)
                        }
                        className="input-field"
                        required
                      >
                        <option value="">Select Division</option>
                        {divisions.map((division) => (
                          <option key={division} value={division}>
                            {division}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        District *
                      </label>
                      <input
                        type="text"
                        value={formData.district}
                        onChange={(e) =>
                          handleInputChange("district", e.target.value)
                        }
                        className="input-field"
                        placeholder="Enter district"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        City *
                      </label>
                      <input
                        type="text"
                        value={formData.city}
                        onChange={(e) =>
                          handleInputChange("city", e.target.value)
                        }
                        className="input-field"
                        placeholder="Enter city"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Area *
                      </label>
                      <input
                        type="text"
                        value={formData.area}
                        onChange={(e) =>
                          handleInputChange("area", e.target.value)
                        }
                        className="input-field"
                        placeholder="Enter area"
                        required
                      />
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Step 3: Details */}
              {currentStep === 3 && (
                <motion.div
                  key="step3"
                  variants={stepVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                >
                  <h3 className="text-h3 text-gray-900 mb-6 flex items-center">
                    <Home className="w-6 h-6 mr-3 text-blue-600" />
                    Address & Details
                  </h3>

                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Complete Address *
                      </label>
                      <textarea
                        value={formData.address}
                        onChange={(e) =>
                          handleInputChange("address", e.target.value)
                        }
                        className="input-field h-24 resize-none"
                        placeholder="Enter complete address with landmarks"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Special Instructions (Optional)
                      </label>
                      <textarea
                        value={formData.specialInstructions}
                        onChange={(e) =>
                          handleInputChange(
                            "specialInstructions",
                            e.target.value
                          )
                        }
                        className="input-field h-32 resize-none"
                        placeholder="Any special requirements, preferences, or instructions for the caregiver..."
                      />
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Step 4: Confirmation */}
              {currentStep === 4 && (
                <motion.div
                  key="step4"
                  variants={stepVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                >
                  <h3 className="text-h3 text-gray-900 mb-6 flex items-center">
                    <CheckCircle className="w-6 h-6 mr-3 text-blue-600" />
                    Confirm Booking
                  </h3>

                  <div className="space-y-6">
                    <div className="bg-gray-50 p-6 rounded-lg">
                      <h4 className="font-semibold text-gray-900 mb-4">
                        Booking Summary
                      </h4>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Service:</span>
                          <span className="font-medium">{service.title}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Duration:</span>
                          <span className="font-medium">
                            {formData.duration} hours
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Location:</span>
                          <span className="font-medium">
                            {formData.area}, {formData.city}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Rate per hour:</span>
                          <span className="font-medium">
                            ৳{service.hourlyRate}
                          </span>
                        </div>
                        <hr />
                        <div className="flex justify-between text-lg font-bold text-blue-600">
                          <span>Total Cost:</span>
                          <span>৳{totalCost}</span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-blue-50 p-4 rounded-lg">
                      <h5 className="font-semibold text-blue-900 mb-2">
                        What happens next?
                      </h5>
                      <ul className="text-sm text-blue-800 space-y-1">
                        <li>• Your booking will be confirmed within 2 hours</li>
                        <li>• We'll match you with a qualified caregiver</li>
                        <li>
                          • You'll receive caregiver details via email/SMS
                        </li>
                        <li>
                          • Payment will be processed after service completion
                        </li>
                      </ul>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Navigation Buttons */}
            <div className="flex justify-between mt-8">
              <button
                type="button"
                onClick={prevStep}
                disabled={currentStep === 1}
                className={`btn-ghost flex items-center ${
                  currentStep === 1 ? "opacity-50 cursor-not-allowed" : ""
                }`}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Previous
              </button>

              {currentStep < 4 ? (
                <button
                  type="button"
                  onClick={nextStep}
                  disabled={!canProceed()}
                  className={`btn-primary flex items-center ${
                    !canProceed() ? "opacity-50 cursor-not-allowed" : ""
                  }`}
                >
                  Next
                  <ArrowRight className="w-4 h-4 ml-2" />
                </button>
              ) : (
                <button
                  type="submit"
                  onClick={handleSubmit}
                  disabled={loading}
                  className="btn-primary flex items-center"
                >
                  {loading ? (
                    <>
                      <div className="loading-spinner w-4 h-4 mr-2" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Confirm Booking
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Booking Summary Sidebar */}
        <div className="lg:col-span-1">
          <div className="card p-6 sticky top-24">
            <h4 className="text-h4 text-gray-900 mb-6">Booking Summary</h4>

            <div className="space-y-4 mb-6">
              <div className="flex items-center">
                <Calendar className="w-5 h-5 text-blue-600 mr-3" />
                <div>
                  <div className="font-medium">{service.title}</div>
                  <div className="text-sm text-gray-600">
                    {formData.duration} hours
                  </div>
                </div>
              </div>

              {formData.division && (
                <div className="flex items-center">
                  <MapPin className="w-5 h-5 text-green-600 mr-3" />
                  <div>
                    <div className="font-medium">Location</div>
                    <div className="text-sm text-gray-600">
                      {formData.area && formData.city
                        ? `${formData.area}, ${formData.city}`
                        : "Not selected"}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center">
                <DollarSign className="w-5 h-5 text-purple-600 mr-3" />
                <div>
                  <div className="font-medium">Total Cost</div>
                  <div className="text-2xl font-bold text-blue-600">
                    ৳{totalCost}
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t pt-4">
              <div className="text-sm text-gray-600 space-y-2">
                <div className="flex items-center">
                  <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                  Verified caregivers
                </div>
                <div className="flex items-center">
                  <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                  24/7 support
                </div>
                <div className="flex items-center">
                  <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                  Secure booking
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
