import mongoose from "mongoose";

/**
 * Email Queue Schema
 * Manages email delivery queue with retry mechanisms
 */
const emailQueueSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: true,
      enum: [
        "booking_confirmation",
        "payment_confirmation",
        "status_update",
        "invoice",
        "welcome",
        "password_reset",
        "reminder",
        "notification",
      ],
      index: true,
    },
    recipient: {
      type: String,
      required: true,
      validate: {
        validator: function (email) {
          return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
        },
        message: "Invalid email format",
      },
    },
    templateId: {
      type: String,
      required: false, // Optional for non-template emails
    },
    subject: {
      type: String,
      required: false, // Required only for non-template emails
    },
    dynamicData: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    attachments: [
      {
        filename: String,
        content: String, // base64 encoded
        type: String,
        disposition: String,
      },
    ],
    status: {
      type: String,
      enum: ["pending", "sent", "failed", "retrying"],
      default: "pending",
      index: true,
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxRetries: {
      type: Number,
      default: 3,
      min: 0,
    },
    scheduledAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    sentAt: {
      type: Date,
      required: false,
    },
    failureReason: {
      type: String,
      required: false,
    },
    messageId: {
      type: String,
      required: false, // SendGrid message ID
    },
    priority: {
      type: String,
      enum: ["low", "normal", "high", "urgent"],
      default: "normal",
      index: true,
    },
    // Reference to related entities
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: false,
    },
    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
      required: false,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for efficient querying
emailQueueSchema.index({ status: 1, scheduledAt: 1 });
emailQueueSchema.index({ type: 1, createdAt: -1 });
emailQueueSchema.index({ recipient: 1, createdAt: -1 });
emailQueueSchema.index({ priority: -1, scheduledAt: 1 });

// Instance methods
emailQueueSchema.methods.markAsSent = function (messageId) {
  this.status = "sent";
  this.sentAt = new Date();
  this.messageId = messageId;
  return this.save();
};

emailQueueSchema.methods.markAsFailed = function (reason) {
  this.status = "failed";
  this.failureReason = reason;
  this.attempts += 1;
  return this.save();
};

emailQueueSchema.methods.scheduleRetry = function (reason, delayMs = 1000) {
  this.status = "retrying";
  this.failureReason = reason;
  this.attempts += 1;
  this.scheduledAt = new Date(Date.now() + delayMs);
  return this.save();
};

emailQueueSchema.methods.canRetry = function () {
  return this.attempts < this.maxRetries;
};

// Static methods
emailQueueSchema.statics.getPendingEmails = function (limit = 10) {
  return this.find({
    status: { $in: ["pending", "retrying"] },
    scheduledAt: { $lte: new Date() },
  })
    .sort({ priority: -1, scheduledAt: 1 })
    .limit(limit);
};

emailQueueSchema.statics.getFailedEmails = function (limit = 50) {
  return this.find({ status: "failed" }).sort({ createdAt: -1 }).limit(limit);
};

emailQueueSchema.statics.getEmailStats = function () {
  return this.aggregate([
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
      },
    },
  ]);
};

emailQueueSchema.statics.addToQueue = function (emailData) {
  const email = new this(emailData);
  return email.save();
};

// Pre-save middleware
emailQueueSchema.pre("save", function (next) {
  // Validate that either templateId or subject is provided
  if (!this.templateId && !this.subject) {
    return next(new Error("Either templateId or subject must be provided"));
  }

  // Set default scheduled time if not provided
  if (!this.scheduledAt) {
    this.scheduledAt = new Date();
  }

  next();
});

// Virtual for retry delay calculation
emailQueueSchema.virtual("nextRetryDelay").get(function () {
  // Exponential backoff: 1s, 2s, 4s, 8s, etc.
  return Math.pow(2, this.attempts) * 1000;
});

const EmailQueue =
  mongoose.models.EmailQueue || mongoose.model("EmailQueue", emailQueueSchema);

export default EmailQueue;
