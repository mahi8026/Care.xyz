import services from "@/lib/data/services.json";
import reviews from "@/lib/data/reviews.json";
import { notFound } from "next/navigation";
import ServiceDetailsClient from "./ServiceDetailsClient";

export async function generateMetadata({ params }) {
  const { id } = await params;
  const service = services.find((s) => s.id === id);

  if (!service) {
    return {
      title: "Service Not Found - Care.xyz",
    };
  }

  return {
    title: `${service.title} - Professional Care Services | Care.xyz`,
    description: `${service.description} Starting from ৳${service.hourlyRate}/hour. Book verified caregivers with background checks and professional training.`,
    keywords: `${service.title}, caregiving, ${
      service.id
    }, care services, professional caregivers, ${service.title.toLowerCase()}`,
    openGraph: {
      title: `${service.title} - Care.xyz`,
      description: service.description,
      type: "website",
      locale: "en_US",
    },
    twitter: {
      card: "summary_large_image",
      title: `${service.title} - Care.xyz`,
      description: service.description,
    },
  };
}

export default async function ServiceDetails({ params }) {
  const { id } = await params;
  const service = services.find((s) => s.id === id);

  if (!service) {
    notFound();
  }

  // Get reviews for this service type
  const serviceReviews = reviews.filter((review) =>
    review.serviceType
      .toLowerCase()
      .includes(service.title.toLowerCase().split(" ")[0])
  );

  const averageRating =
    serviceReviews.length > 0
      ? serviceReviews.reduce((sum, review) => sum + review.rating, 0) /
        serviceReviews.length
      : 0;

  return (
    <ServiceDetailsClient
      service={service}
      serviceReviews={serviceReviews}
      averageRating={averageRating}
    />
  );
}
