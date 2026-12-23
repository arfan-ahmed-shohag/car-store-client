# AutoSphere

A car marketplace storefront with customer and admin dashboards, built with React, TypeScript and Redux Toolkit. Customers browse cars by colour variant, compare them, check out with Stripe or cash on delivery, download invoices and review the cars they bought. Admins run the catalogue, orders, coupons and home page content.

**Live site:** [autosphere-6smm.onrender.com](https://autosphere-6smm.onrender.com)
&nbsp;·&nbsp; **API:** [api-autosphere.onrender.com](https://api-autosphere.onrender.com/api/v1/health)
&nbsp;·&nbsp; **Backend repo:** [Car-Store-server](https://github.com/arfan-ahmed-shohag/Car-Store-server)

> Both apps run on Render's free tier. After a quiet period, the first page load can take up to a minute while the API wakes up.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-RTK_Query-764ABC?logo=redux&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)
![Stripe](https://img.shields.io/badge/Stripe-Checkout-635BFF?logo=stripe&logoColor=white)

## Features

### Storefront
- **Catalogue:**
  - filters for brand, body type, fuel, category, condition, colour, availability and price;
  - search, sorting and pagination, with loading skeletons.
- **Car details:**
  - each colour has its own gallery, so picking a colour switches the photos (`?color=` in the URL);
  - specs, features, stock, reviews and similar cars.
- **Compare** cars side by side.
- **Wishlist:** saved in the browser for guests, and synced to the account after sign-in.
- **Cart drawer** with a fly-to-cart animation.
- **USD / BDT switch:** prices show in either currency, using the live exchange rate.
- **Home page:** hero slides, promotions and deals, all managed from the admin dashboard.
- **Dark and light themes**, toasts, back-to-top, and a layout that works on phone, tablet and desktop.

### Checkout and orders
- Saved addresses, with country, region, city and area lists (Bangladesh in detail).
- Coupons, a delivery fee, and **Stripe Checkout** or **cash on delivery**.
- The total is previewed before the order is placed.
- An order is placed only once, even when the button is clicked twice.
- **Order confirmation page:**
  - the order's status and a progress timeline;
  - the items with their photos, and the delivery details;
  - "what happens next".
- **PDF invoice** download.
- Emails at each status change, with the invoice attached when the order is confirmed.

### Customer dashboard
- Overview: total spent, orders waiting for payment (with Pay now) and recent orders.
- Order history with invoice downloads.
- **Verified-purchase reviews**: only a customer who received a car can review it. The dashboard lists delivered cars that aren't reviewed yet.
- Profile and avatar upload, saved addresses and a password change.

### Admin dashboard
- Sales and order analytics with charts.
- **Products** with colour variants, stock per variant, and image galleries uploaded straight to Cloudinary.
- **Product settings:** brands, categories, colours, features and the other catalogue options.
- **Orders:** fulfilment (`PROCESSING → SHIPPED → DELIVERED`), cancellation with a Stripe refund, and invoice download.
- **Coupons** and **checkout settings** (delivery fee, payment methods).
- **Customers and admins**, **reviews** and **contact messages**.
- **Storefront content:** hero slides, promotions and deals.

### Accounts
- Registration and login, with the server's validation messages shown on each field.
- Forgot and reset password.
- Optional demo-account buttons on the login page.
- **Sessions:**
  - a short-lived access token plus an httpOnly refresh cookie;
  - when the access token expires, it is refreshed once, in the background, so the user stays signed in;
  - a refresh that fails because of the network or a server error doesn't sign the user out.

## Tech stack

| Area | Tools |
| --- | --- |
| UI | React 18, TypeScript, Tailwind CSS, shadcn/ui (Radix), Ant Design, lucide-react |
| State and data | Redux Toolkit, RTK Query, redux-persist |
| Routing | React Router 7, with the dashboards loaded lazily |
| Forms | react-hook-form |
| Charts and motion | Chart.js (react-chartjs-2), Framer Motion |
| Feedback | sonner toasts, SweetAlert2 |
| Build | Vite 6 |
| Deploy | Docker (nginx) on Render |

## Getting started

Requirements: Node.js 20 or later, Yarn, and the [AutoSphere API](https://github.com/arfan-ahmed-shohag/Car-Store-server) running locally or deployed.

```bash
git clone https://github.com/arfan-ahmed-shohag/car-store-client.git
cd car-store-client
yarn install
cp .env.example .env     # point VITE_API_URL at the API
yarn dev                 # http://localhost:5173
```

### Environment variables

| Variable | Purpose |
| --- | --- |
| `VITE_API_URL` | API base URL, including `/api/v1`. Default `http://localhost:5000/api/v1`. |
| `VITE_DEMO_USER_EMAIL`, `VITE_DEMO_USER_PASSWORD` | Optional: show a "demo customer" button on the login page. |
| `VITE_DEMO_ADMIN_EMAIL`, `VITE_DEMO_ADMIN_PASSWORD` | Optional: show a "demo admin" button on the login page. |

Vite writes `VITE_*` values into the JavaScript at build time. Never put real credentials in them.

## Scripts

| Command | What it does |
| --- | --- |
| `yarn dev` | Start the dev server |
| `yarn build` | Check types (`tsc -b`) and build for production |
| `yarn lint` | Run ESLint |
| `yarn preview` | Serve the production build locally |

## Project structure

```
src/
  pages/            storefront pages, auth pages, and the user/admin dashboards
    dashboard/      dashboard screens and shared building blocks
  components/       shared UI (shadcn/ui, skeletons, address fields)
  redux/
    api/baseApi.ts  RTK Query base: auth header, single-flight token refresh, response unwrapping
    fetchers/       API slices per area (products, orders, account, admin, ...)
  routers/          route tables; dashboards are lazy-loaded
  layout/           page layouts and the protected route
  types/api.ts      API response types
  utils/, lib/      helpers (order progress, invoice download, fly-to-cart, ...)
public/images/      bundled car photos and storefront images
```

## Docker and Render

The image builds the site with Vite and serves it with nginx. Pass the `VITE_*` values as build arguments:

```bash
docker build --build-arg VITE_API_URL=https://api-autosphere.onrender.com/api/v1 -t autosphere-web .
docker run -p 8080:8080 autosphere-web      # http://localhost:8080
```

- nginx listens on `$PORT` (default 8080).
- Unknown paths return `index.html`, so the app's own routes work.
- Hashed `/assets` files are cached for a year; the page itself is never cached.
- `/healthz` is the health check.

To deploy on Render, create a **Web Service** from this repo with **Runtime: Docker**:

- **Health check path:** `/healthz`.
- **Environment variables:** `VITE_API_URL`, and the `VITE_DEMO_*` values if you want the demo buttons. Render passes the service's environment variables to the Docker build as build arguments.
- **After changing a `VITE_*` value,** deploy again. The new value takes effect only when the site is rebuilt.

## Author

**Arfan Ahmed** · [arfanahmed.tech](https://arfanahmed.tech) · [GitHub](https://github.com/arfan-ahmed-shohag)
