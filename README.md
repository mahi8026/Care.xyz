# Care.xyz - Baby Sitting & Elderly Care Service Platform

Care.xyz is a comprehensive web application that connects families with reliable and trusted caregivers for children, elderly, and individuals with special needs. The platform makes caregiving easy, safe, and accessible for everyone.

## 🌟 Features

### Core Features

- **Responsive Design**: Fully responsive across mobile, tablet, and desktop devices
- **User Authentication**: Email & Password login, Google Social Login
- **Dynamic Booking System**: Duration-based booking with location selection
- **Automatic Cost Calculation**: Real-time calculation based on duration × service charge
- **Booking Management**: Track booking status (Pending/Confirmed/Completed/Cancelled)
- **Service Overview**: Three main services - Baby Care, Elderly Care, Sick People Care

### Services Offered

1. **Baby Care Service** (৳150/hour)

   - Professional babysitting and childcare
   - Certified childcare professionals
   - Age-appropriate activities and games
   - Emergency first aid trained caregivers

2. **Elderly Care Service** (৳200/hour)

   - Compassionate elderly care
   - Medication management and reminders
   - Mobility and physical assistance
   - Companionship and emotional support

3. **Sick People Care Service** (৳250/hour)
   - Specialized medical care assistance
   - Post-operative care support
   - Chronic condition management
   - 24/7 emergency response

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- MongoDB database
- Google OAuth credentials (optional)
- Email service credentials (for notifications)

### Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd care.xyz
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Set up environment variables**
   Create a `.env` file in the root directory:

   ```env
   MONGODB_URI=your_mongodb_connection_string
   MONGODB_NAME=your_database_name
   GOOGLE_CLIENT_ID=your_google_client_id
   GOOGLE_CLIENT_SECRET=your_google_client_secret
   NEXTAUTH_SECRET=your_nextauth_secret
   NEXTAUTH_URL=http://localhost:3000
   EMAIL_USER=your_email_address
   EMAIL_PASS=your_email_app_password
   ```

4. **Run the development server**

   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 📱 Pages & Routes

### Public Routes

- `/` - Homepage with services overview and testimonials
- `/service/[id]` - Individual service detail pages
- `/login` - User authentication
- `/register` - User registration

### Private Routes (Authentication Required)

- `/booking/[id]` - Service booking form
- `/my-bookings` - User's booking history and management

### API Routes

- `/api/auth/[...nextauth]` - NextAuth authentication
- `/api/auth/register` - User registration
- `/api/bookings` - Booking management (GET, POST)

## 🛠️ Technology Stack

- **Frontend**: Next.js 16, React 19, Tailwind CSS, DaisyUI
- **Backend**: Next.js API Routes, NextAuth.js
- **Database**: MongoDB
- **Authentication**: NextAuth.js (Credentials + Google OAuth)
- **Styling**: Tailwind CSS with DaisyUI components
- **Email**: Nodemailer
- **Notifications**: SweetAlert2
- **Icons**: React Icons

## 📋 Key Features Implementation

### Authentication System

- Email/Password authentication with bcrypt hashing
- Google OAuth integration
- Password validation (6+ chars, 1 uppercase, 1 lowercase)
- Session management with JWT strategy

### Booking System

- Dynamic cost calculation based on duration and hourly rates
- Location selection with Bangladesh divisions
- Real-time form validation
- Email confirmation upon booking
- Status tracking (Pending/Confirmed/Completed/Cancelled)

### User Experience

- Responsive design for all devices
- Loading states and error handling
- Success/error notifications
- Protected routes with automatic redirects

## 🔧 Configuration

### Database Collections

- `users` - User accounts and profiles
- `bookings` - Service bookings and history
- `services` - Service information (stored in JSON for this demo)

### Environment Setup

The application requires several environment variables for full functionality:

- MongoDB connection for data persistence
- Google OAuth for social login
- Email service for booking confirmations
- NextAuth secret for session security

## 🚀 Deployment

### Build for Production

```bash
npm run build
npm start
```

### Environment Variables for Production

Update the `NEXTAUTH_URL` to your production domain:

```env
NEXTAUTH_URL=https://your-domain.com
```

## 📞 Support

For support and inquiries:

- Email: support@care.xyz
- Phone: +880 1234-567890

## 📄 License

This project is licensed under the MIT License.

---

**Care.xyz** - Making caregiving easy, safe, and accessible for everyone. 💙
