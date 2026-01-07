"use client";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import divisions from "@/lib/data/division.json";
import { calculateBookingPricing, formatCurrency } from "@/lib/pricing-utils";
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
  Shield,
  FileText,
} from "lucide-react";

// Import enhanced form components
import EnhancedInput from "../forms/EnhancedInput";
import EnhancedSelect from "../forms/EnhancedSelect";
import EnhancedTextarea from "../forms/EnhancedTextarea";
import EnhancedButton from "../forms/EnhancedButton";

// Import payment components
import PaymentForm from "../payment/PaymentForm";
import PaymentSummary from "../payment/PaymentSummary";
import PaymentSuccess from "../payment/PaymentSuccess";
import PaymentFailure from "../payment/PaymentFailure";

export default function EnhancedBookingWizard({ service }) {
  const { data: session } = useSession();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [paymentStep, setPaymentStep] = useState("summary"); // summary, payment, processing, success, failure

  const [formData, setFormData] = useState({
    duration: service.minDuration,
    division: "",
    district: "",
    city: "",
    area: "",
    address: "",
    specialInstructions: "",
  });

  const [paymentData, setPaymentData] = useState({
    paymentIntent: null,
    error: null,
    booking: null,
  });

  // Calculate pricing with taxes and fees
  const pricing = calculateBookingPricing(
    formData.duration,
    service.hourlyRate
  );

  const steps = [
    { id: 1, title: "Duration", icon: Clock },
    { id: 2, title: "Location", icon: MapPin },
    { id: 3, title: "Details", icon: User },
    { id: 4, title: "Payment", icon: CreditCard },
    { id: 5, title: "Confirmation", icon: CheckCircle },
  ];

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const nextStep = () => {
    if (currentStep < 5) {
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
      case 4:
        return paymentStep === "success";
      default:
        return true;
    }
  };

  // Handle payment confirmation
  const handlePaymentConfirm = async () => {
    if (!session) {
      Swal.fire({
        title: "Login Required",
        text: "Please login to complete your booking",
        icon: "warning",
        confirmButtonText: "Login Now",
      }).then(() => {
        router.push("/login");
      });
      return;
    }

    setPaymentStep("payment");
  };

  // Handle successful payment
  const handlePaymentSuccess = async (paymentResult) => {
    setLoading(true);
    setPaymentStep("processing");

    try {
      // The payment result should already contain the booking information
      // from the secure payment processor
      if (paymentResult.booking) {
        setPaymentData({
          paymentIntent: paymentResult.paymentIntent,
          booking: paymentResult.booking,
          error: null,
        });
        setPaymentStep("success");
        nextStep(); // Move to confirmation step
      } else {
        // Fallback: create booking manually if not created by payment processor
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
          pricing,
          hourlyRate: service.hourlyRate,
          paymentIntentId: paymentResult.id,
          status: "Confirmed",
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
          const booking = await response.json();
          setPaymentData({
            paymentIntent: paymentResult,
            booking,
            error: null,
          });
          setPaymentStep("success");
          nextStep(); // Move to confirmation step
        } else {
          throw new Error("Failed to create booking");
        }
      }
    } catch (error) {
      console.error("Booking creation error:", error);
      setPaymentData({
        paymentIntent: paymentResult,
        booking: null,
        error,
      });
      setPaymentStep("failure");
    } finally {
      setLoading(false);
    }
  };

  // Handle payment failure
  const handlePaymentError = (error) => {
    setPaymentData({
      paymentIntent: null,
      booking: null,
      error,
    });
    setPaymentStep("failure");
  };

  // Handle payment retry
  const handlePaymentRetry = () => {
    setPaymentStep("payment");
    setPaymentData({
      paymentIntent: null,
      booking: null,
      error: null,
    });
  };

  // Handle going back from payment
  const handlePaymentGoBack = () => {
    setPaymentStep("summary");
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
    <div className="max-w-6xl mx-auto">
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

      <div className="grid lg:grid-cols-4 gap-8">
        {/* Form Steps */}
        <div className="lg:col-span-3">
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
                          className="w-full h-3 bg-gradient-to-r from-blue-200 to-blue-600 rounded-lg appearance-none cursor-pointer slider focus:outline-none focus:ring-2 focus:ring-blue-500"
                          style={{
                            background: `linear-gradient(to right, #dbeafe 0%, #dbeafe ${
                              ((formData.duration - service.minDuration) /
                                (service.maxDuration - service.minDuration)) *
                              100
                            }%, #2563eb ${
                              ((formData.duration - service.minDuration) /
                                (service.maxDuration - service.minDuration)) *
                              100
                            }%, #2563eb 100%)`,
                          }}
                        />
                        <div className="flex justify-between text-sm text-gray-500 mt-2">
                          <span>{service.minDuration}h</span>
                          <span>{service.maxDuration}h</span>
                        </div>
                      </div>
                      <motion.div
                        className="mt-6 text-center"
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: 0.3 }}
                      >
                        <motion.div
                          className="text-h2 text-blue-600 font-bold"
                          key={formData.duration}
                          initial={{ scale: 1.1 }}
                          animate={{ scale: 1 }}
                          transition={{ duration: 0.2 }}
                        >
                          {formData.duration} hours
                        </motion.div>
                        <div className="text-body text-gray-600">
                          Selected duration
                        </div>
                        <div className="text-sm text-blue-600 font-medium mt-2">
                          Estimated cost:{" "}
                          {formatCurrency(
                            formData.duration * service.hourlyRate
                          )}
                        </div>
                      </motion.div>
                    </div>

                    <motion.div
                      className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-xl border border-blue-200"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 }}
                    >
                      <h4 className="font-semibold text-blue-900 mb-3 flex items-center">
                        <Clock className="w-5 h-5 mr-2" />
                        Duration Guidelines:
                      </h4>
                      <ul className="text-sm text-blue-800 space-y-2">
                        <li className="flex items-center">
                          <CheckCircle className="w-4 h-4 mr-2 text-blue-600" />
                          Minimum booking: {service.minDuration} hours
                        </li>
                        <li className="flex items-center">
                          <CheckCircle className="w-4 h-4 mr-2 text-blue-600" />
                          Maximum booking: {service.maxDuration} hours
                        </li>
                        <li className="flex items-center">
                          <CheckCircle className="w-4 h-4 mr-2 text-blue-600" />
                          Extended care available upon request
                        </li>
                      </ul>
                    </motion.div>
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

                  <div className="space-y-6">
                    <div className="grid md:grid-cols-2 gap-6">
                      <EnhancedSelect
                        label="Division"
                        placeholder="Select Division"
                        value={formData.division}
                        onChange={(e) =>
                          handleInputChange("division", e.target.value)
                        }
                        options={divisions.map((division) => ({
                          value: division,
                          label: division,
                        }))}
                        required
                        icon={MapPin}
                        searchable
                        hint="Choose your division from the list"
                      />

                      <EnhancedInput
                        label="District"
                        type="text"
                        value={formData.district}
                        onChange={(e) =>
                          handleInputChange("district", e.target.value)
                        }
                        placeholder="Enter district"
                        required
                        icon={MapPin}
                        hint="Enter your district name"
                      />

                      <EnhancedInput
                        label="City"
                        type="text"
                        value={formData.city}
                        onChange={(e) =>
                          handleInputChange("city", e.target.value)
                        }
                        placeholder="Enter city"
                        required
                        icon={MapPin}
                        hint="Enter your city name"
                      />

                      <EnhancedInput
                        label="Area"
                        type="text"
                        value={formData.area}
                        onChange={(e) =>
                          handleInputChange("area", e.target.value)
                        }
                        placeholder="Enter area"
                        required
                        icon={MapPin}
                        hint="Enter your area or neighborhood"
                      />
                    </div>

                    <motion.div
                      className="bg-gradient-to-r from-green-50 to-emerald-50 p-6 rounded-xl border border-green-200"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 }}
                    >
                      <h4 className="font-semibold text-green-900 mb-3 flex items-center">
                        <Shield className="w-5 h-5 mr-2" />
                        Service Coverage:
                      </h4>
                      <ul className="text-sm text-green-800 space-y-2">
                        <li className="flex items-center">
                          <CheckCircle className="w-4 h-4 mr-2 text-green-600" />
                          Available in all major cities
                        </li>
                        <li className="flex items-center">
                          <CheckCircle className="w-4 h-4 mr-2 text-green-600" />
                          Verified caregivers in your area
                        </li>
                        <li className="flex items-center">
                          <CheckCircle className="w-4 h-4 mr-2 text-green-600" />
                          Same-day booking available
                        </li>
                      </ul>
                    </motion.div>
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
                    <EnhancedTextarea
                      label="Complete Address"
                      value={formData.address}
                      onChange={(e) =>
                        handleInputChange("address", e.target.value)
                      }
                      placeholder="Enter complete address with landmarks..."
                      required
                      rows={4}
                      autoResize
                      maxLength={500}
                      showCharCount
                      hint="Include nearby landmarks, building name, and floor details for easy location"
                    />

                    <EnhancedTextarea
                      label="Special Instructions"
                      value={formData.specialInstructions}
                      onChange={(e) =>
                        handleInputChange("specialInstructions", e.target.value)
                      }
                      placeholder="Any special requirements, preferences, or instructions for the caregiver..."
                      rows={4}
                      autoResize
                      maxLength={1000}
                      showCharCount
                      hint="Optional: Share any specific needs, medical conditions, or preferences"
                    />

                    <motion.div
                      className="bg-gradient-to-r from-purple-50 to-pink-50 p-6 rounded-xl border border-purple-200"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 }}
                    >
                      <h4 className="font-semibold text-purple-900 mb-3 flex items-center">
                        <FileText className="w-5 h-5 mr-2" />
                        Helpful Tips:
                      </h4>
                      <ul className="text-sm text-purple-800 space-y-2">
                        <li className="flex items-center">
                          <CheckCircle className="w-4 h-4 mr-2 text-purple-600" />
                          Mention any allergies or medical conditions
                        </li>
                        <li className="flex items-center">
                          <CheckCircle className="w-4 h-4 mr-2 text-purple-600" />
                          Include emergency contact information
                        </li>
                        <li className="flex items-center">
                          <CheckCircle className="w-4 h-4 mr-2 text-purple-600" />
                          Specify preferred caregiver gender if needed
                        </li>
                        <li className="flex items-center">
                          <CheckCircle className="w-4 h-4 mr-2 text-purple-600" />
                          Note any special equipment or supplies needed
                        </li>
                      </ul>
                    </motion.div>
                  </div>
                </motion.div>
              )}

              {/* Step 4: Payment */}
              {currentStep === 4 && (
                <motion.div
                  key="step4"
                  variants={stepVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                >
                  <h3 className="text-h3 text-gray-900 mb-6 flex items-center">
                    <CreditCard className="w-6 h-6 mr-3 text-blue-600" />
                    Payment
                  </h3>

                  {paymentStep === "summary" && (
                    <PaymentSummary
                      booking={{
                        ...formData,
                        serviceName: service.title,
                        userEmail: session?.user?.email,
                        userName: session?.user?.name,
                        location: {
                          division: formData.division,
                          district: formData.district,
                          city: formData.city,
                          area: formData.area,
                          address: formData.address,
                        },
                      }}
                      service={service}
                      pricing={{
                        ...pricing,
                        fees: pricing.serviceFee, // Map serviceFee to fees for compatibility
                      }}
                      paymentMethod={{ brand: "visa", last4: "4242" }} // Placeholder
                      onConfirm={handlePaymentConfirm}
                      onEdit={() => setCurrentStep(3)}
                      loading={loading}
                    />
                  )}

                  {paymentStep === "payment" && (
                    <div className="space-y-6">
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                        <div className="flex items-start">
                          <Shield className="w-5 h-5 text-blue-600 mr-3 mt-0.5" />
                          <div>
                            <h4 className="text-sm font-medium text-blue-900 mb-1">
                              Secure Payment
                            </h4>
                            <p className="text-sm text-blue-800">
                              Your payment information is encrypted and secure.
                              You will be charged{" "}
                              {formatCurrency(pricing.total)} for this booking.
                            </p>
                          </div>
                        </div>
                      </div>

                      <PaymentForm
                        amount={pricing.total}
                        currency="usd"
                        bookingData={{
                          serviceId: service.id,
                          serviceName: service.title,
                          duration: formData.duration,
                          location: {
                            division: formData.division,
                            district: formData.district,
                            city: formData.city,
                            area: formData.area,
                            address: formData.address,
                          },
                          specialInstructions: formData.specialInstructions,
                          pricing: {
                            subtotal: pricing.subtotal,
                            taxes: pricing.taxes,
                            serviceFee: pricing.serviceFee,
                            total: pricing.total,
                          },
                        }}
                        onSuccess={handlePaymentSuccess}
                        onError={handlePaymentError}
                        loading={loading}
                      />

                      <button
                        onClick={handlePaymentGoBack}
                        className="w-full mt-4 py-2 px-4 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors duration-200"
                      >
                        Back to Summary
                      </button>
                    </div>
                  )}

                  {paymentStep === "failure" && (
                    <PaymentFailure
                      error={paymentData.error}
                      booking={{
                        ...formData,
                        serviceName: service.title,
                        totalCost: pricing.total,
                        location: {
                          division: formData.division,
                          district: formData.district,
                          city: formData.city,
                          area: formData.area,
                          address: formData.address,
                        },
                      }}
                      onRetryPayment={handlePaymentRetry}
                      onGoBack={handlePaymentGoBack}
                      onContactSupport={() => {
                        window.open("mailto:support@care.xyz", "_blank");
                      }}
                    />
                  )}
                </motion.div>
              )}

              {/* Step 5: Confirmation */}
              {currentStep === 5 && paymentStep === "success" && (
                <motion.div
                  key="step5"
                  variants={stepVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                >
                  <PaymentSuccess
                    booking={paymentData.booking}
                    paymentIntent={paymentData.paymentIntent}
                    onDownloadReceipt={() => {
                      // Handle receipt download
                      console.log("Download receipt");
                    }}
                    onViewBookings={() => {
                      router.push("/my-bookings");
                    }}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Navigation Buttons */}
            {currentStep < 5 && paymentStep !== "success" && (
              <motion.div
                className="flex justify-between mt-8"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
              >
                <EnhancedButton
                  variant="ghost"
                  onClick={prevStep}
                  disabled={currentStep === 1}
                  icon={ArrowLeft}
                  iconPosition="left"
                >
                  Previous
                </EnhancedButton>

                {currentStep < 4 && (
                  <EnhancedButton
                    variant="primary"
                    onClick={nextStep}
                    disabled={!canProceed()}
                    icon={ArrowRight}
                    iconPosition="right"
                  >
                    Next Step
                  </EnhancedButton>
                )}
              </motion.div>
            )}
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
                  <div className="font-medium">Pricing</div>
                  <div className="text-sm text-gray-600 space-y-1">
                    <div className="flex justify-between">
                      <span>Subtotal:</span>
                      <span>{formatCurrency(pricing.subtotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Service fee:</span>
                      <span>{formatCurrency(pricing.serviceFee)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Taxes:</span>
                      <span>{formatCurrency(pricing.taxes)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-blue-600 border-t pt-1">
                      <span>Total:</span>
                      <span>{formatCurrency(pricing.total)}</span>
                    </div>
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
                  Secure payment
                </div>
                <div className="flex items-center">
                  <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                  Money-back guarantee
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
