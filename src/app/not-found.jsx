import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="text-center">
        <div className="mb-8">
          <h1 className="text-9xl font-bold text-gray-300">404</h1>
          <div className="text-6xl mb-4">🔍</div>
        </div>

        <h2 className="text-3xl font-bold text-gray-800 mb-4">
          Page Not Found
        </h2>

        <p className="text-lg text-gray-600 mb-8 max-w-md mx-auto">
          Sorry, we couldn't find the page you're looking for. The page might
          have been moved, deleted, or you entered the wrong URL.
        </p>

        <div className="space-y-4">
          <Link href="/" className="btn btn-primary btn-lg">
            Return to Home
          </Link>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mt-6">
            <Link href="/#services" className="btn btn-outline">
              Browse Services
            </Link>
            <Link href="/my-bookings" className="btn btn-outline">
              My Bookings
            </Link>
            <Link href="/login" className="btn btn-outline">
              Login
            </Link>
          </div>
        </div>

        <div className="mt-12 text-sm text-gray-500">
          <p>Need help? Contact us at support@care.xyz</p>
        </div>
      </div>
    </div>
  );
}
