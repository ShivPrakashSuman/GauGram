# 🥛 GauGram Dairy & Bakery

<div align="center">
  <img src="public/assets/images/logo.png" alt="GauGram Logo" width="220" style="border-radius: 10px; box-shadow: 0 4px 15px rgba(0,0,0,0.1);" />
  
  <h3>Fresh Dairy & Bakery E-Commerce Platform</h3>
  <p><strong>Modern, Fast, and Feature-Rich</strong></p>
  
  [![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org)
  [![React](https://img.shields.io/badge/React-19-blue?logo=react)](https://react.dev)
  [![TypeScript](https://img.shields.io/badge/TypeScript-5+-blue?logo=typescript)](https://www.typescriptlang.org)
  [![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-blue?logo=tailwindcss)](https://tailwindcss.com)
  [![MongoDB](https://img.shields.io/badge/MongoDB-Latest-green?logo=mongodb)](https://www.mongodb.com)
  
</div>

---

## 📱 About

GauGram is a **full-featured dairy and bakery e-commerce platform** built with cutting-edge technologies. It provides a seamless shopping experience for customers and powerful tools for business management.

### ✨ Key Features

- 🛒 **Smart Shopping** - Product browsing, category-based store, cart & wishlist
- 🔐 **Secure Auth** - Customer authentication & account management
- 💳 **Flexible Payments** - Razorpay online payments + Cash on Delivery
- 📊 **Admin Dashboard** - Manage products, orders, customers, analytics
- 📧 **Smart Notifications** - Email & WhatsApp support
- 📈 **SEO Ready** - Optimized metadata & public settings
- 🚀 **High Performance** - MongoDB-backed, optimized caching
- 🎨 **Beautiful UI** - Responsive design with smooth animations

## 🛠️ Tech Stack

| Category | Technologies |
|----------|---|
| **Frontend** | Next.js 16, React 19, TypeScript, Tailwind CSS |
| **Styling** | Framer Motion, Swiper, Recharts |
| **Backend** | Node.js, MongoDB, Mongoose |
| **Auth** | Better Auth |
| **Payments** | Razorpay |
| **Notifications** | Nodemailer, Twilio (WhatsApp) |
| **State Management** | Zustand |
| **Tools** | ESLint, ImageKit |

## 📁 Project Structure

```
GauGram/
├── 📄 public/              # Static assets
│   └── assets/
│       ├── css/            # Stylesheets
│       ├── images/         # Images & logos
│       ├── icone/          # Icons
│       ├── js/             # Client-side scripts
│       └── vendor/         # Third-party libraries
├── 📄 scripts/             # Database seed scripts
├── 📄 src/
│   ├── app/                # Next.js app router
│   │   ├── (site)/        # Public website routes
│   │   ├── (auth)/        # Authentication routes
│   │   ├── api/           # API endpoints
│   │   └── dashboard/     # Admin dashboard
│   ├── components/         # Reusable React components
│   ├── contexts/           # React context providers
│   ├── hooks/              # Custom React hooks
│   ├── lib/                # Utilities & helpers
│   ├── stores/             # Zustand state stores
│   ├── types/              # TypeScript definitions
│   └── styles/             # Global styles
└── 📄 Configuration files
```

## 📋 Prerequisites

Before getting started, ensure you have:

| Requirement | Version |
|---|---|
| **Node.js** | 20+ |
| **npm** | Latest |
| **MongoDB** | Cloud or Local Instance |
| **Git** | Latest |

### Optional Services
- 💳 **Razorpay Account** - For online payments
- 📧 **SMTP Provider** - For email notifications (Gmail, SendGrid, etc.)
- 💬 **Twilio Account** - For WhatsApp notifications

## ⚙️ Installation & Setup

### 1️⃣ Clone & Install

```bash
git clone https://github.com/yourusername/gaugram.git
cd gaugram
npm install
```

### 2️⃣ Configure Environment

Create a `.env.local` file in the project root:

```bash
# App
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Database
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>/<database>?retryWrites=true&w=majority

# Authentication
BETTER_AUTH_SECRET=your_secret_key
BETTER_AUTH_URL=http://localhost:3000

# Payments (Razorpay Test Mode)
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxx

# Email Notifications
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM=your-email@gmail.com

# WhatsApp (Optional)
TWILIO_SID=your_twilio_sid
TWILIO_AUTH=your_twilio_auth_token
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886

# Image Storage
IMAGEKIT_PUBLIC_KEY=your_public_key
IMAGEKIT_PRIVATE_KEY=your_private_key
IMAGEKIT_URL_ENDPOINT=your_url_endpoint
```

### 3️⃣ Seed Database (Optional)

```bash
npm run seed
```

### 4️⃣ Start Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 🚀 Quick Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Create production build |
| `npm run start` | Run production build |
| `npm run lint` | Lint codebase |
| `npm run seed` | Seed database with initial data |

---

## 📦 Features in Detail

### 🛍️ Public Website

- 🏠 **Homepage** - Banners, categories, featured products, testimonials
- 🏪 **Shop** - Product listing, filtering, search, sorting
- 📦 **Cart & Checkout** - Add/remove items, apply discounts, secure checkout
- ❤️ **Wishlist** - Save favorite products for later
- 📋 **Order Tracking** - Track delivery status in real-time
- 📚 **Blog** - Content management system for articles
- ℹ️ **Info Pages** - About, FAQ, Contact, Terms, Privacy, etc.
- 📍 **Store Locator** - Find nearby stores

### 🔐 Authentication & Security

- 👤 **Customer Accounts** - Secure registration & login
- 🔑 **Password Recovery** - Email-based reset flow
- 👥 **Role-Based Access** - Admin, Staff, Customer roles
- 🍪 **Session Management** - Cookie & token-based auth via Better Auth

### 📊 Admin Dashboard

- 📈 **Analytics** - Sales, revenue, customer insights
- 🛒 **Product Management** - Add, edit, organize products
- 📦 **Order Management** - Track and manage orders
- 👥 **Customer Management** - View customer details & history
- 💰 **Payment Ledger** - Track payments & transactions
- 📧 **Notifications** - Configure email & WhatsApp alerts
- ⚙️ **Settings** - Manage app configuration & SEO

### 💳 Payment & Orders

- 💵 **Razorpay Integration** - Secure online payments
- 🚚 **Cash on Delivery** - COD option for customers
- ✅ **Payment Verification** - Server-side signature validation
- 📊 **Payment History** - Track all transactions

### 📧 Notifications

- 📨 **Email Alerts** - Order updates, promotions
- 💬 **WhatsApp Messages** - Order status via WhatsApp (Twilio)
- 📅 **Scheduled Notifications** - Monthly reminders
- 🔔 **Smart Alerts** - Payment & delivery notifications

---

## 🔧 Configuration

### Database Setup

```bash
# Connect to MongoDB Atlas or local instance
# Ensure database name is in the URI path
mongodb+srv://user:password@cluster.mongodb.net/gaugram
```

### Email Service

- Supports Gmail, SendGrid, AWS SES
- Configure SMTP credentials in `.env.local`

### Image Management

- Integrated with ImageKit for image optimization
- Automatic thumbnail generation
- CDN delivery for fast loading

---

## ❓ Troubleshooting

### 🔴 MongoDB Connection Error
```bash
✓ Check MONGODB_URI is set
✓ Verify database name is in URI
✓ Ensure MongoDB cluster is accessible
✓ Check network connectivity
```

### 🔴 Razorpay Payment Failed
```bash
✓ Verify RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET
✓ Confirm test/live mode matches credentials
✓ Check API permissions in Razorpay dashboard
```

### 🔴 Emails Not Sending
```bash
✓ Verify SMTP credentials
✓ Enable "Less secure apps" (Gmail)
✓ Check SMTP_FROM is valid
✓ Verify recipient email is correct
```

### 🔴 WhatsApp Integration Issues
```bash
✓ Validate Twilio credentials
✓ Confirm phone numbers are in correct format
✓ Check Twilio account balance
✓ Verify Twilio WhatsApp sandbox is active
```

---

## License

This project is **private and proprietary** to GauGram. Unauthorized copying, distribution, or use is prohibited without explicit permission.

---

## 💬 Support & Contact

📧 **Email:** shivsuman600@gmail.com  
📱 **Phone:** 9057760469  
🌐 **Website:** [gaugram.in](https://gaugram.in)

---

<div align="center">
  <p><strong>Made with ❤️ for GauGram Dairy & Bakery</strong></p>
  <p>© 2024 GauGram. All rights reserved.</p>
</div>
