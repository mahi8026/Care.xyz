import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import BookingForm from "./BookingForm";
import EnhancedBookingWizard from "@/components/booking/EnhancedBookingWizard";
import services from "@/lib/data/services.json";
import { notFound } from "next/navigation";

export default async function BookingPage({ params }) {
  const session = await getServerSession();

  if (!session) {
    redirect("/login");
  }

  const { id } = await params;
  const service = services.find((s) => s.id === id);

  if (!service) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-800 mb-4">
            Book {service.title}
          </h1>
          <p className="text-lg text-gray-600">
            Fill out the form below to book your care service
          </p>
        </div>

        {/* Service Info Card */}
        <div className="max-w-4xl mx-auto mb-8">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-xl font-semibold mb-3">{service.title}</h3>
                <p className="text-gray-600 mb-4">{service.description}</p>
                <div className="flex items-center gap-4">
                  <span className="text-2xl font-bold text-primary">
                    ৳{service.hourlyRate}/hour
                  </span>
                  <span className="text-sm text-gray-500">
                    Min: {service.minDuration}h | Max: {service.maxDuration}h
                  </span>
                </div>
              </div>
              <div>
                <h4 className="font-semibold mb-3">Key Features:</h4>
                <ul className="space-y-2">
                  {service.features.slice(0, 4).map((feature, index) => (
                    <li
                      key={index}
                      className="flex items-center text-sm text-gray-600"
                    >
                      <svg
                        className="w-4 h-4 text-green-500 mr-2"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Booking Wizard */}
        <EnhancedBookingWizard service={service} />
      </div>
    </div>
  );
}
