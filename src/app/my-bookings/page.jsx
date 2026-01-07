import { getServerSession } from "next-auth";
import { dbConnect } from "@/lib/dbConnect"; // 1. Change this import name
import { redirect } from "next/navigation";

export default async function MyBookings() {
  const session = await getServerSession();
  if (!session) redirect("/login");

  // 2. Use dbConnect here (it returns the collection directly)
  const bookingsCollection = dbConnect("bookings");

  // Find bookings for this specific user
  const bookings = await bookingsCollection
    .find({ userId: session.user.id })
    .toArray();

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-2xl font-bold mb-4">My Bookings</h1>
      <div className="grid gap-4">
        {bookings.map((booking) => (
          <div
            key={booking._id}
            className="border p-4 rounded shadow flex justify-between items-center"
          >
            <div>
              <h3 className="font-bold">{booking.serviceName}</h3>
              <p className="text-sm text-gray-500">
                {new Date(booking.createdAt).toLocaleDateString()}
              </p>
              <p>Cost: ${booking.totalCost}</p>
            </div>
            <div>
              <span
                className={`px-3 py-1 rounded text-sm ${
                  booking.status === "Pending"
                    ? "bg-yellow-100 text-yellow-800"
                    : booking.status === "Confirmed"
                    ? "bg-green-100 text-green-800"
                    : "bg-gray-100"
                }`}
              >
                {booking.status}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
