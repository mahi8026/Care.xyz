"use client";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Settings,
  Plus,
  Edit,
  Trash2,
  Eye,
  DollarSign,
  Clock,
  Users,
  Star,
  Save,
  X,
} from "lucide-react";

const ServiceCard = ({ service, onEdit, onDelete, onView }) => {
  return (
    <motion.div
      className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow duration-200"
      whileHover={{ scale: 1.02 }}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            {service.title}
          </h3>
          <p className="text-sm text-gray-600 line-clamp-2">
            {service.description}
          </p>
        </div>
        <div className="flex items-center space-x-1 ml-4">
          <button
            onClick={() => onView(service)}
            className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors duration-200"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            onClick={() => onEdit(service)}
            className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors duration-200"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            onClick={() => onDelete(service)}
            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors duration-200"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="flex items-center space-x-2">
          <DollarSign className="w-4 h-4 text-green-600" />
          <span className="text-sm text-gray-600">
            <span className="font-semibold text-gray-900">
              ${service.hourlyRate}
            </span>
            /hour
          </span>
        </div>
        <div className="flex items-center space-x-2">
          <Clock className="w-4 h-4 text-blue-600" />
          <span className="text-sm text-gray-600">
            {service.minDuration}-{service.maxDuration}h
          </span>
        </div>
        <div className="flex items-center space-x-2">
          <Users className="w-4 h-4 text-purple-600" />
          <span className="text-sm text-gray-600">
            {service.bookingsCount || 0} bookings
          </span>
        </div>
        <div className="flex items-center space-x-2">
          <Star className="w-4 h-4 text-yellow-600" />
          <span className="text-sm text-gray-600">
            {service.rating || "No rating"}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {service.features?.slice(0, 3).map((feature, index) => (
          <span
            key={index}
            className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full"
          >
            {feature}
          </span>
        ))}
        {service.features?.length > 3 && (
          <span className="px-2 py-1 bg-gray-100 text-gray-500 text-xs rounded-full">
            +{service.features.length - 3} more
          </span>
        )}
      </div>

      <div className="flex items-center justify-between">
        <span
          className={`px-2 py-1 rounded-full text-xs font-medium ${
            service.isActive
              ? "bg-green-100 text-green-800"
              : "bg-red-100 text-red-800"
          }`}
        >
          {service.isActive ? "Active" : "Inactive"}
        </span>
        <span className="text-xs text-gray-500">
          Updated{" "}
          {new Date(service.updatedAt || Date.now()).toLocaleDateString()}
        </span>
      </div>
    </motion.div>
  );
};

const ServiceModal = ({ service, isOpen, onClose, mode, onSave }) => {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    hourlyRate: "",
    minDuration: "",
    maxDuration: "",
    features: [],
    isActive: true,
  });
  const [newFeature, setNewFeature] = useState("");

  useEffect(() => {
    if (service && mode !== "add") {
      setFormData({
        title: service.title || "",
        description: service.description || "",
        hourlyRate: service.hourlyRate || "",
        minDuration: service.minDuration || "",
        maxDuration: service.maxDuration || "",
        features: service.features || [],
        isActive: service.isActive !== undefined ? service.isActive : true,
      });
    } else {
      setFormData({
        title: "",
        description: "",
        hourlyRate: "",
        minDuration: "",
        maxDuration: "",
        features: [],
        isActive: true,
      });
    }
  }, [service, mode, isOpen]);

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleAddFeature = () => {
    if (newFeature.trim() && !formData.features.includes(newFeature.trim())) {
      setFormData((prev) => ({
        ...prev,
        features: [...prev.features, newFeature.trim()],
      }));
      setNewFeature("");
    }
  };

  const handleRemoveFeature = (index) => {
    setFormData((prev) => ({
      ...prev,
      features: prev.features.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <motion.div
        className="bg-white rounded-lg p-6 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold text-gray-900">
            {mode === "add"
              ? "Add New Service"
              : mode === "edit"
              ? "Edit Service"
              : "Service Details"}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors duration-200 text-2xl"
          >
            ×
          </button>
        </div>

        {mode === "view" ? (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Service Name
                </label>
                <p className="text-gray-900">{service?.title}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Hourly Rate
                </label>
                <p className="text-gray-900">${service?.hourlyRate}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Min Duration
                </label>
                <p className="text-gray-900">{service?.minDuration} hours</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Max Duration
                </label>
                <p className="text-gray-900">{service?.maxDuration} hours</p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <p className="text-gray-900">{service?.description}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Features
              </label>
              <div className="flex flex-wrap gap-2">
                {service?.features?.map((feature, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full"
                  >
                    {feature}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Service Name *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => handleInputChange("title", e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Hourly Rate ($) *
                </label>
                <input
                  type="number"
                  value={formData.hourlyRate}
                  onChange={(e) =>
                    handleInputChange("hourlyRate", parseFloat(e.target.value))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  min="0"
                  step="0.01"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Min Duration (hours) *
                </label>
                <input
                  type="number"
                  value={formData.minDuration}
                  onChange={(e) =>
                    handleInputChange("minDuration", parseInt(e.target.value))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  min="1"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Max Duration (hours) *
                </label>
                <input
                  type="number"
                  value={formData.maxDuration}
                  onChange={(e) =>
                    handleInputChange("maxDuration", parseInt(e.target.value))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  min="1"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description *
              </label>
              <textarea
                value={formData.description}
                onChange={(e) =>
                  handleInputChange("description", e.target.value)
                }
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Features
              </label>
              <div className="flex space-x-2 mb-3">
                <input
                  type="text"
                  value={newFeature}
                  onChange={(e) => setNewFeature(e.target.value)}
                  placeholder="Add a feature..."
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  onKeyPress={(e) =>
                    e.key === "Enter" &&
                    (e.preventDefault(), handleAddFeature())
                  }
                />
                <button
                  type="button"
                  onClick={handleAddFeature}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {formData.features.map((feature, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center px-3 py-1 bg-blue-100 text-blue-800 text-sm rounded-full"
                  >
                    {feature}
                    <button
                      type="button"
                      onClick={() => handleRemoveFeature(index)}
                      className="ml-2 text-blue-600 hover:text-blue-800"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                id="isActive"
                checked={formData.isActive}
                onChange={(e) =>
                  handleInputChange("isActive", e.target.checked)
                }
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <label
                htmlFor="isActive"
                className="ml-2 block text-sm text-gray-900"
              >
                Service is active and available for booking
              </label>
            </div>
          </form>
        )}

        <div className="flex space-x-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 py-2 px-4 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200"
          >
            {mode === "view" ? "Close" : "Cancel"}
          </button>
          {mode !== "view" && (
            <button
              onClick={handleSubmit}
              className="flex-1 py-2 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200 flex items-center justify-center space-x-2"
            >
              <Save className="w-4 h-4" />
              <span>{mode === "add" ? "Create Service" : "Save Changes"}</span>
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default function ServiceManagement() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedService, setSelectedService] = useState(null);
  const [modalMode, setModalMode] = useState("view");
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    fetchServices();
  }, []);

  const fetchServices = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/admin/services");
      if (response.ok) {
        const data = await response.json();
        // Ensure data is an array
        setServices(Array.isArray(data) ? data : data.services || []);
      } else {
        console.warn(
          "Admin services API not available, trying public services API"
        );
        // Load from local services.json for development
        const servicesResponse = await fetch("/api/services");
        if (servicesResponse.ok) {
          const servicesData = await servicesResponse.json();
          const processedServices = Array.isArray(servicesData)
            ? servicesData
            : [];
          setServices(
            processedServices.map((service) => ({
              ...service,
              bookingsCount: Math.floor(Math.random() * 50),
              rating: (Math.random() * 2 + 3).toFixed(1),
              isActive: true,
              updatedAt: new Date().toISOString(),
            }))
          );
        } else {
          console.warn("Services API not available, setting empty array");
          setServices([]);
        }
      }
    } catch (error) {
      console.error("Error fetching services:", error);
      // Set empty array on error to prevent filter issues
      setServices([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAddService = () => {
    setSelectedService(null);
    setModalMode("add");
    setIsModalOpen(true);
  };

  const handleEditService = (service) => {
    setSelectedService(service);
    setModalMode("edit");
    setIsModalOpen(true);
  };

  const handleViewService = (service) => {
    setSelectedService(service);
    setModalMode("view");
    setIsModalOpen(true);
  };

  const handleDeleteService = (service) => {
    if (confirm(`Are you sure you want to delete "${service.title}"?`)) {
      setServices((prev) =>
        (Array.isArray(prev) ? prev : []).filter((s) => s.id !== service.id)
      );
    }
  };

  const handleSaveService = async (formData) => {
    try {
      if (modalMode === "add") {
        const newService = {
          id: `service_${Date.now()}`,
          ...formData,
          bookingsCount: 0,
          rating: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        setServices((prev) => [...prev, newService]);
      } else {
        setServices((prev) =>
          (Array.isArray(prev) ? prev : []).map((service) =>
            service.id === selectedService.id
              ? { ...service, ...formData, updatedAt: new Date().toISOString() }
              : service
          )
        );
      }
      setIsModalOpen(false);
    } catch (error) {
      console.error("Error saving service:", error);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-gray-900">
            Service Management
          </h1>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, index) => (
            <div key={`service-skeleton-${index}`} className="animate-pulse">
              <div className="bg-gray-200 h-64 rounded-lg"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">Service Management</h1>
        <button
          onClick={handleAddService}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
        >
          <Plus className="w-4 h-4" />
          <span>Add Service</span>
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-50 rounded-lg">
              <Settings className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {Array.isArray(services) ? services.length : 0}
              </p>
              <p className="text-sm text-gray-600">Total Services</p>
            </div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-green-50 rounded-lg">
              <Users className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {Array.isArray(services)
                  ? services.filter((s) => s.isActive).length
                  : 0}
              </p>
              <p className="text-sm text-gray-600">Active Services</p>
            </div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-purple-50 rounded-lg">
              <DollarSign className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                $
                {Array.isArray(services) && services.length > 0
                  ? (
                      services.reduce(
                        (sum, s) => sum + (s.hourlyRate || 0),
                        0
                      ) / services.length
                    ).toFixed(0)
                  : 0}
              </p>
              <p className="text-sm text-gray-600">Avg. Rate/Hour</p>
            </div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-orange-50 rounded-lg">
              <Star className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {Array.isArray(services) &&
                services.filter((s) => s.rating).length > 0
                  ? (
                      services.reduce(
                        (sum, s) => sum + (parseFloat(s.rating) || 0),
                        0
                      ) / services.filter((s) => s.rating).length
                    ).toFixed(1)
                  : "N/A"}
              </p>
              <p className="text-sm text-gray-600">Avg. Rating</p>
            </div>
          </div>
        </div>
      </div>

      {/* Services Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {(Array.isArray(services) ? services : []).map((service) => (
          <ServiceCard
            key={service.id || service._id || `service-${Math.random()}`}
            service={service}
            onEdit={handleEditService}
            onDelete={handleDeleteService}
            onView={handleViewService}
          />
        ))}
      </div>

      {(Array.isArray(services) ? services : []).length === 0 && (
        <div className="text-center py-12">
          <Settings className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No services found
          </h3>
          <p className="text-gray-500 mb-4">
            Get started by adding your first service
          </p>
          <button
            onClick={handleAddService}
            className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
          >
            <Plus className="w-4 h-4" />
            <span>Add Service</span>
          </button>
        </div>
      )}

      {/* Service Modal */}
      <ServiceModal
        service={selectedService}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        mode={modalMode}
        onSave={handleSaveService}
      />
    </div>
  );
}
