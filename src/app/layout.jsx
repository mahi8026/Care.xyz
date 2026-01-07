import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import NextAuthProvider from "@/provider/NextAuthProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Care.xyz - Trusted Care Services for Your Family",
  description:
    "Find reliable and trusted care services for children, elderly, and family members. Professional babysitting, elderly care, and medical care services.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="light">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <NextAuthProvider>
          <Navbar />
          {children}
          <footer className="bg-gray-800 text-white py-12">
            <div className="container mx-auto px-4">
              <div className="grid md:grid-cols-4 gap-8">
                <div>
                  <h3 className="text-xl font-bold mb-4">Care.xyz</h3>
                  <p className="text-gray-300">
                    Trusted care services for your family. Professional,
                    reliable, and compassionate caregivers.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold mb-4">Services</h4>
                  <ul className="space-y-2 text-gray-300">
                    <li>
                      <a href="/service/baby-care" className="hover:text-white">
                        Baby Care
                      </a>
                    </li>
                    <li>
                      <a
                        href="/service/elderly-care"
                        className="hover:text-white"
                      >
                        Elderly Care
                      </a>
                    </li>
                    <li>
                      <a href="/service/sick-care" className="hover:text-white">
                        Sick Care
                      </a>
                    </li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold mb-4">Company</h4>
                  <ul className="space-y-2 text-gray-300">
                    <li>
                      <a href="/about" className="hover:text-white">
                        About Us
                      </a>
                    </li>
                    <li>
                      <a href="/contact" className="hover:text-white">
                        Contact
                      </a>
                    </li>
                    <li>
                      <a href="/privacy" className="hover:text-white">
                        Privacy Policy
                      </a>
                    </li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold mb-4">Contact</h4>
                  <p className="text-gray-300">
                    Email: support@care.xyz
                    <br />
                    Phone: +880 1234-567890
                  </p>
                </div>
              </div>
              <div className="border-t border-gray-700 mt-8 pt-8 text-center text-gray-300">
                <p>&copy; 2024 Care.xyz. All rights reserved.</p>
              </div>
            </div>
          </footer>
        </NextAuthProvider>
      </body>
    </html>
  );
}
