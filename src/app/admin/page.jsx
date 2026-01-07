import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import AdminDashboard from "@/components/admin/AdminDashboard";

// Loading component for the admin dashboard
function AdminLoading() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Loading Admin Dashboard...</p>
      </div>
    </div>
  );
}

export default async function AdminPage() {
  const session = await getServerSession();

  // Check if user is logged in
  if (!session) {
    redirect("/login?callbackUrl=/admin");
  }

  // Check if user has admin privileges
  // For now, we'll use email-based admin check
  // In production, this should be role-based from database
  const adminEmails = [
    "admin@care.xyz",
    "mahimrahman07@gmail.com", // Your email for testing
    "narutominato14@gmail.com", // Added your email
  ];

  if (!adminEmails.includes(session.user.email)) {
    redirect("/?error=unauthorized");
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Suspense fallback={<AdminLoading />}>
        <AdminDashboard user={session.user} />
      </Suspense>
    </div>
  );
}

export const metadata = {
  title: "Admin Dashboard - Care.xyz",
  description: "Administrative dashboard for managing Care.xyz platform",
};
