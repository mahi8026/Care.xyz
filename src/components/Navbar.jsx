"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart,
  User,
  Calendar,
  LogOut,
  Menu,
  X,
  ChevronDown,
  Bell,
  Settings,
  Shield,
  CreditCard,
} from "lucide-react";

export default function Navbar() {
  const { data: session, status } = useSession();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navVariants = {
    hidden: { y: -100 },
    visible: {
      y: 0,
      transition: {
        type: "spring",
        stiffness: 300,
        damping: 30,
      },
    },
  };

  const mobileMenuVariants = {
    hidden: {
      opacity: 0,
      height: 0,
      transition: {
        duration: 0.2,
      },
    },
    visible: {
      opacity: 1,
      height: "auto",
      transition: {
        duration: 0.3,
        ease: "easeOut",
      },
    },
  };

  const userMenuVariants = {
    hidden: {
      opacity: 0,
      scale: 0.95,
      y: -10,
    },
    visible: {
      opacity: 1,
      scale: 1,
      y: 0,
      transition: {
        duration: 0.2,
        ease: "easeOut",
      },
    },
  };

  return (
    <motion.nav
      variants={navVariants}
      initial="hidden"
      animate="visible"
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        isScrolled
          ? "bg-white/95 backdrop-blur-xl shadow-2xl border-b border-gray-200/50"
          : "bg-white/90 backdrop-blur-lg shadow-lg"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 lg:h-20">
          {/* Enhanced Logo */}
          <Link href="/" className="flex items-center space-x-3 group">
            <motion.div
              whileHover={{ scale: 1.1, rotate: 5 }}
              transition={{ type: "spring", stiffness: 400 }}
              className="relative"
            >
              <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg group-hover:shadow-xl transition-all duration-300">
                <Heart className="w-6 h-6 text-white" />
              </div>
              <motion.div
                className="absolute inset-0 bg-gradient-to-br from-red-500/30 to-pink-500/30 rounded-2xl blur-lg"
                animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0.8, 0.5] }}
                transition={{ duration: 2, repeat: Infinity }}
              />
            </motion.div>
            <div className="flex flex-col">
              <span className="text-2xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
                Care.xyz
              </span>
              <span className="text-xs text-gray-500 font-medium -mt-1">
                Professional Care
              </span>
            </div>
          </Link>

          {/* Enhanced Desktop Navigation */}
          <div className="hidden lg:flex items-center space-x-8">
            <Link
              href="/"
              className="relative text-gray-700 hover:text-blue-600 font-semibold transition-all duration-300 group px-4 py-2 rounded-xl hover:bg-blue-50"
            >
              Home
              <motion.div className="absolute -bottom-1 left-4 w-0 h-0.5 bg-gradient-to-r from-blue-600 to-purple-600 group-hover:w-8 transition-all duration-300" />
            </Link>
            <a
              href="#services"
              className="relative text-gray-700 hover:text-blue-600 font-semibold transition-all duration-300 group px-4 py-2 rounded-xl hover:bg-blue-50"
            >
              Services
              <motion.div className="absolute -bottom-1 left-4 w-0 h-0.5 bg-gradient-to-r from-blue-600 to-purple-600 group-hover:w-8 transition-all duration-300" />
            </a>
            {session && (
              <Link
                href="/my-bookings"
                className="relative flex items-center space-x-2 text-gray-700 hover:text-blue-600 font-semibold transition-all duration-300 group px-4 py-2 rounded-xl hover:bg-blue-50"
              >
                <Calendar className="w-4 h-4" />
                <span>My Bookings</span>
                <motion.div className="absolute -bottom-1 left-4 w-0 h-0.5 bg-gradient-to-r from-blue-600 to-purple-600 group-hover:w-20 transition-all duration-300" />
              </Link>
            )}
            {session &&
              [
                "admin@care.xyz",
                "mahimrahman07@gmail.com",
                "narutominato14@gmail.com",
              ].includes(session.user?.email) && (
                <Link
                  href="/admin"
                  className="relative flex items-center space-x-2 text-purple-700 hover:text-purple-600 font-semibold transition-all duration-300 group px-4 py-2 rounded-xl hover:bg-purple-50"
                >
                  <Shield className="w-4 h-4" />
                  <span>Admin</span>
                  <motion.div className="absolute -bottom-1 left-4 w-0 h-0.5 bg-gradient-to-r from-purple-600 to-pink-600 group-hover:w-16 transition-all duration-300" />
                </Link>
              )}
          </div>

          {/* Enhanced Auth Section */}
          <div className="flex items-center space-x-4">
            {status === "loading" ? (
              <div className="w-8 h-8 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
            ) : session ? (
              <div className="relative">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center space-x-3 p-3 rounded-2xl hover:bg-gray-50 transition-all duration-300 border border-gray-200/50 hover:border-gray-300/50 shadow-sm hover:shadow-md"
                >
                  <div className="relative">
                    <img
                      src={session.user?.image || "/default-avatar.png"}
                      alt={session.user?.name || "User"}
                      className="w-10 h-10 rounded-xl object-cover ring-2 ring-blue-500/20 hover:ring-blue-500/40 transition-all duration-300"
                    />
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
                  </div>
                  <div className="hidden sm:block text-left">
                    <div className="text-sm font-semibold text-gray-900">
                      {session.user?.name}
                    </div>
                    <div className="text-xs text-gray-500">
                      {session.user?.email}
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-gray-500 transition-transform duration-300 ${
                      isUserMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </motion.button>

                {/* Enhanced User Dropdown Menu */}
                <AnimatePresence>
                  {isUserMenuOpen && (
                    <motion.div
                      variants={userMenuVariants}
                      initial="hidden"
                      animate="visible"
                      exit="hidden"
                      className="absolute right-0 mt-3 w-72 bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-gray-200/50 py-3 overflow-hidden"
                    >
                      {/* User Info Header */}
                      <div className="px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-blue-50 to-purple-50">
                        <div className="flex items-center space-x-3">
                          <img
                            src={session.user?.image || "/default-avatar.png"}
                            alt={session.user?.name || "User"}
                            className="w-12 h-12 rounded-2xl object-cover ring-2 ring-white shadow-lg"
                          />
                          <div>
                            <div className="text-sm font-bold text-gray-900">
                              {session.user?.name}
                            </div>
                            <div className="text-xs text-gray-600">
                              {session.user?.email}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Menu Items */}
                      <div className="py-2">
                        <Link
                          href="/my-bookings"
                          className="flex items-center px-6 py-3 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-all duration-200 group"
                          onClick={() => setIsUserMenuOpen(false)}
                        >
                          <div className="w-8 h-8 bg-blue-100 rounded-xl flex items-center justify-center mr-3 group-hover:bg-blue-200 transition-colors duration-200">
                            <Calendar className="w-4 h-4 text-blue-600" />
                          </div>
                          <span className="font-medium">My Bookings</span>
                        </Link>

                        {[
                          "admin@care.xyz",
                          "mahimrahman07@gmail.com",
                          "narutominato14@gmail.com",
                        ].includes(session.user?.email) && (
                          <Link
                            href="/admin"
                            className="flex items-center px-6 py-3 text-sm text-purple-700 hover:bg-purple-50 hover:text-purple-600 transition-all duration-200 group"
                            onClick={() => setIsUserMenuOpen(false)}
                          >
                            <div className="w-8 h-8 bg-purple-100 rounded-xl flex items-center justify-center mr-3 group-hover:bg-purple-200 transition-colors duration-200">
                              <Settings className="w-4 h-4 text-purple-600" />
                            </div>
                            <span className="font-medium">Admin Dashboard</span>
                          </Link>
                        )}

                        <Link
                          href="/profile"
                          className="flex items-center px-6 py-3 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-all duration-200 group"
                          onClick={() => setIsUserMenuOpen(false)}
                        >
                          <div className="w-8 h-8 bg-gray-100 rounded-xl flex items-center justify-center mr-3 group-hover:bg-gray-200 transition-colors duration-200">
                            <Settings className="w-4 h-4 text-gray-600" />
                          </div>
                          <span className="font-medium">Profile Settings</span>
                        </Link>

                        <Link
                          href="/payment-history"
                          className="flex items-center px-6 py-3 text-sm text-gray-700 hover:bg-green-50 hover:text-green-900 transition-all duration-200 group"
                          onClick={() => setIsUserMenuOpen(false)}
                        >
                          <div className="w-8 h-8 bg-green-100 rounded-xl flex items-center justify-center mr-3 group-hover:bg-green-200 transition-colors duration-200">
                            <CreditCard className="w-4 h-4 text-green-600" />
                          </div>
                          <span className="font-medium">Payment History</span>
                        </Link>

                        <Link
                          href="/notifications"
                          className="flex items-center px-6 py-3 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-all duration-200 group"
                          onClick={() => setIsUserMenuOpen(false)}
                        >
                          <div className="w-8 h-8 bg-yellow-100 rounded-xl flex items-center justify-center mr-3 group-hover:bg-yellow-200 transition-colors duration-200">
                            <Bell className="w-4 h-4 text-yellow-600" />
                          </div>
                          <span className="font-medium">Notifications</span>
                          <div className="ml-auto w-2 h-2 bg-red-500 rounded-full"></div>
                        </Link>
                      </div>

                      <hr className="my-2 border-gray-100" />

                      <button
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          signOut({ callbackUrl: "/" });
                        }}
                        className="w-full flex items-center px-6 py-3 text-sm text-red-600 hover:bg-red-50 hover:text-red-700 transition-all duration-200 group"
                      >
                        <div className="w-8 h-8 bg-red-100 rounded-xl flex items-center justify-center mr-3 group-hover:bg-red-200 transition-colors duration-200">
                          <LogOut className="w-4 h-4 text-red-600" />
                        </div>
                        <span className="font-medium">Sign Out</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="flex items-center space-x-4">
                <Link
                  href="/login"
                  className="flex items-center space-x-2 text-gray-700 hover:text-blue-600 font-semibold transition-all duration-300 px-4 py-2 rounded-xl hover:bg-blue-50"
                >
                  <User className="w-4 h-4" />
                  <span className="hidden sm:block">Sign In</span>
                </Link>
                <Link
                  href="/register"
                  className="relative inline-flex items-center justify-center px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-2xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 overflow-hidden group"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-700 to-purple-700 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <span className="relative z-10">Get Started</span>
                </Link>
              </div>
            )}

            {/* Enhanced Mobile Menu Button */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden p-3 text-gray-700 hover:text-blue-600 transition-colors bg-gray-50 hover:bg-blue-50 rounded-2xl border border-gray-200/50 hover:border-blue-200/50"
            >
              {isMobileMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </motion.button>
          </div>
        </div>

        {/* Enhanced Mobile Menu */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              variants={mobileMenuVariants}
              initial="hidden"
              animate="visible"
              exit="hidden"
              className="lg:hidden border-t border-gray-200/50 bg-white/95 backdrop-blur-xl"
            >
              <div className="py-6 space-y-2 px-4">
                <Link
                  href="/"
                  className="flex items-center px-4 py-3 text-gray-700 hover:text-blue-600 hover:bg-blue-50 rounded-2xl transition-all duration-300 font-semibold"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <div className="w-8 h-8 bg-blue-100 rounded-xl flex items-center justify-center mr-3">
                    <Heart className="w-4 h-4 text-blue-600" />
                  </div>
                  Home
                </Link>
                <a
                  href="#services"
                  className="flex items-center px-4 py-3 text-gray-700 hover:text-blue-600 hover:bg-blue-50 rounded-2xl transition-all duration-300 font-semibold"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <div className="w-8 h-8 bg-green-100 rounded-xl flex items-center justify-center mr-3">
                    <Shield className="w-4 h-4 text-green-600" />
                  </div>
                  Services
                </a>
                {session && (
                  <>
                    <Link
                      href="/my-bookings"
                      className="flex items-center px-4 py-3 text-gray-700 hover:text-blue-600 hover:bg-blue-50 rounded-2xl transition-all duration-300 font-semibold"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <div className="w-8 h-8 bg-blue-100 rounded-xl flex items-center justify-center mr-3">
                        <Calendar className="w-4 h-4 text-blue-600" />
                      </div>
                      My Bookings
                    </Link>
                    <Link
                      href="/payment-history"
                      className="flex items-center px-4 py-3 text-gray-700 hover:text-green-600 hover:bg-green-50 rounded-2xl transition-all duration-300 font-semibold"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <div className="w-8 h-8 bg-green-100 rounded-xl flex items-center justify-center mr-3">
                        <CreditCard className="w-4 h-4 text-green-600" />
                      </div>
                      Payment History
                    </Link>
                  </>
                )}
                {session &&
                  [
                    "admin@care.xyz",
                    "mahimrahman07@gmail.com",
                    "narutominato14@gmail.com",
                  ].includes(session.user?.email) && (
                    <Link
                      href="/admin"
                      className="flex items-center px-4 py-3 text-purple-700 hover:text-purple-600 hover:bg-purple-50 rounded-2xl transition-all duration-300 font-semibold"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <div className="w-8 h-8 bg-purple-100 rounded-xl flex items-center justify-center mr-3">
                        <Shield className="w-4 h-4 text-purple-600" />
                      </div>
                      Admin Dashboard
                    </Link>
                  )}
                {!session && (
                  <div className="px-4 pt-6 border-t border-gray-200/50 space-y-3">
                    <Link
                      href="/login"
                      className="flex items-center justify-center w-full py-3 text-gray-700 hover:text-blue-600 border-2 border-gray-200 hover:border-blue-200 rounded-2xl transition-all duration-300 font-semibold"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <User className="w-4 h-4 mr-2" />
                      Sign In
                    </Link>
                    <Link
                      href="/register"
                      className="flex items-center justify-center w-full py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-2xl hover:shadow-lg transition-all duration-300 font-semibold"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      Get Started
                    </Link>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.nav>
  );
}
