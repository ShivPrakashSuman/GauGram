# GauGram Dairy & Bakery

GauGram is a full-featured dairy and bakery e-commerce platform built with Next.js. It includes a customer-facing storefront, authentication, cart and checkout flow, dashboard for managing products/orders/customers, and CMS-driven content for the public site.

## Overview

This project powers the public website and admin experience for a local dairy brand with:

- Product browsing and category-based store pages
- Cart, wishlist, and checkout flow
- Customer authentication and account management
- Razorpay online payments and COD option
- Dashboard for products, orders, payments, customers, and CMS settings
- Email and WhatsApp notification support
- SEO metadata and public settings management
- MongoDB-backed data storage and Better Auth session handling

## Tech Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS
- MongoDB + Mongoose
- Better Auth
- Zustand for client state
- Recharts and TanStack Table for analytics/dashboard views
- Framer Motion + Swiper for UI/animation interactions
- Razorpay payment gateway
- Nodemailer + Twilio for notifications

## Project Structure

```bash
.
├── public/
│   └── assets/
├── scripts/
├── src/
│   ├── app/
│   ├── components/
│   ├── contexts/
│   ├── hooks/
│   ├── lib/
│   ├── stores/
│   ├── styles/
│   └── types/
├── .eslintrc.*
├── next.config.ts
├── package.json
├── tsconfig.json
├── README.md
└── ...
```

## Prerequisites

Before running the project, make sure you have:

- Node.js 20+
- npm
- MongoDB instance or connection string
- Razorpay account (for online payments)
- SMTP email provider or mail configuration
- Twilio account (optional, for WhatsApp notifications)

## Installation

```bash
npm install
```

## Environment Variables

Create a `.env.local` file in the project root with variables similar to the following:

```bash
# App URL
NEXT_PUBLIC_APP_URL=http://localhost:3000

# MongoDB
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/<database-name>?retryWrites=true&w=majority

# Razorpay
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret

# Email / Notifications
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM=your-email@gmail.com

# Twilio (optional)
TWILIO_SID=your_twilio_sid
TWILIO_AUTH=your_twilio_auth_token
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886

# Optional image/media config
IMAGEKIT_PRIVATE_KEY=your_imagekit_private_key
API_ALLOWED_ORIGINS=http://localhost:3000
MONTHLY_NOTIFY_DAY=1
```

> If `NEXT_PUBLIC_APP_URL` is missing, the app falls back to `http://localhost:3000`.

## Run the Project

### Development

```bash
npm run dev
```

Then open:

- Frontend: http://localhost:3000

### Production build

```bash
npm run build
npm run start
```

## Available Scripts

```bash
npm run dev     # run in development mode
npm run build   # create production build
npm run start   # run production build
npm run lint    # lint the codebase
```

## Features in Detail

### Public Website

The site includes:

- Homepage with banners, category blocks, highlights and featured products
- Shop section with product listing and filtering
- About, contact, FAQ, store locator, blog, and legal pages
- Cart, wishlist, and order tracking pages

### Authentication and Roles

- Customer registration/login using Better Auth
- Role-based dashboard access for staff/admin flows
- Session handling via cookies and bearer tokens

### Dashboard

The admin area is designed for:

- Product management
- Orders and order status tracking
- Customer management
- Payment records and ledger awareness
- Store settings / public settings / SEO controls
- Notification configuration and analytics overview

### Payment Integration

- COD support is available
- Razorpay online payments are integrated for checkout and verification
- Payment signature verification is handled server-side

### Content and Settings

The app reads configurable data from settings and CMS sections, including:

- homepage configuration
- public site data
- SEO values
- business settings and notification credentials

## Important Notes

- MongoDB URI must include a database name in the path, for example `mongodb://.../<dbName>`.
- The app expects `MONGODB_URI` and related secrets to be configured before startup.
- For password reset and auth flows, make sure the frontend URL is correctly set in the environment.
- Some features such as email, WhatsApp, and Razorpay require valid credentials to function.

## Common Troubleshooting

### MongoDB connection error

Check that:

- `MONGODB_URI` is defined
- the database name is present in the URI
- your MongoDB cluster is reachable from the environment

### Payment issues

Check:

- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- correct Razorpay mode and account configuration

### Email/WhatsApp not sending

Verify:

- `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`
- `TWILIO_SID`, `TWILIO_AUTH`, `TWILIO_WHATSAPP_FROM`

## License

This project is private and intended for the GauGram business workflow. Please follow your organization’s internal usage and distribution rules before sharing or deploying publicly.

## Support

For setup help or deployment questions, contact the project maintainer or the internal engineering team managing this application.
