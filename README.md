AutoSphere - Online Vehicle Marketplace
==========================

Welcome to **AutoSphere**, a modern and user-friendly online platform for browsing, purchasing, and managing vehicle orders. This project provides an intuitive experience for both customers and administrators, offering advanced analytics, secure payment integration, and seamless user interactions.

🚀 Live Demo
------------

🔗 [**AutoSphere Live URL**](https://auto-sphere-ashy.vercel.app/)

📌 Features
-----------

### 🛒 **User Features**

*   Browse a wide range of cars with filters (brand, price, and model)
    
*   View detailed specifications of each car
    
*   Securely purchase vehicles using **ShurjoPay**
    
*   Manage order history and payments
    
*   Submit and view customer reviews
    

### 🛠 **Admin Dashboard**

*   View **monthly profit analytics** via a graph 📊
    
*   Track **cars sold by brand** in another graph 🚗
    
*   Manage total **users, orders, deliveries, and pending shipments**
    
*   Ensure smooth inventory and logistics management
    

### 💡 **Additional Features**

*   Fully **responsive** design for mobile, tablet, and desktop
    
*   **Fast and optimized performance** with Vite
    
*   **Secure authentication system** for users and admins
    

🏗️ Tech Stack
--------------

*   **Frontend:** React, TypeScript, Vite, Tailwind CSS
    
*   **Backend:** Node.js, Express.js, MongoDB, nodemailer
    
*   **Authentication:** JSON Web Tokens (JWT)
    
*   **Payment Integration:** ShurjoPay
    
*   **Deployment:** Vercel (Frontend), Vercel (Backend)
    

📂 Installation and Setup
-------------------------

### **1️⃣ Prerequisites**

Ensure you have the following installed:

*   Node.js (v18+ recommended)
    
*   MongoDB (local or cloud instance)


### Frontend:  

#### **2️⃣ Clone the Repository**

```bash
    git clone https://github.com/asuselessbrain/car-store-client.git
  ```

#### **3️⃣ Install Dependencies**

```bash
    cd car-store-client
    npm install
  ```

#### Run Frontend:
```bash
    npm run dev
  ```

### Backend:

#### **2️⃣ Clone the Repository**

```bash
    git clone https://github.com/asuselessbrain/Car-Store-server.git
  ```

#### **3️⃣ Install Dependencies**

```bash
    cd Car-Store-server
    npm install
  ```

### **4️⃣ Environment Variables**

Create a .env file in the backend directory and configure:

```bash
    NODE_ENV=development
    PORT=5000  
    DB_URL=your_mongodb_connection_string   
    BCYPT_SALT_ROUNDS=12  
    JWT_SECRET=your_jwt_secret  
    JWT_REFRESH_SECRET=your_jwt_refresh_secret   
    SP_ENDPOINT=https://sandbox.shurjopayment.com  
    SP_USERNAME=your_shurjopay_username 
    SP_PASSWORD=your_shurjopay_password   
    SP_PREFIX=SP  
    SP_RETURN_URL=https://car-store-frontend-delta.vercel.app/verify-order
    cloud_name = yout_cloudinary_cloud_name
    api_key = yout_cloudinary_api_key
    api_secret = yout_cloudinary_api_secret
  ```

#### Run Backend Server:

```bash
    npm run start:dev
  ```


The project will be available at [**http://localhost:5173/**](http://localhost:5173/)
    

🎯 Future Enhancements
----------------------

*   Additional **payment gateways** for flexibility
    
*   More **sorting and filtering** options for better user experience
    
*   Improved **admin analytics** for data-driven decisions
    

💡 _Enjoy seamless car shopping with AutoSphere!_ 🚗💨

Docker and Render
-----------------

The image builds the site with Vite and serves it with nginx. Vite writes the `VITE_*` values into the JavaScript **at build time**, so pass them as build arguments:

```bash
docker build --build-arg VITE_API_URL=https://autosphere-api.onrender.com/api/v1 -t autosphere-web .
docker run -p 8080:8080 autosphere-web      # http://localhost:8080
```

nginx listens on `$PORT` (default 8080). Unknown paths return `index.html`, so the app's own routes work. Hashed `/assets` files are cached for a year and the page itself is never cached. `/healthz` is the health check.

To deploy on Render, create a **Web Service** from this repo with **Runtime: Docker**:

- **Health check path:** `/healthz`.
- **Environment variables:** add `VITE_API_URL` (and the optional `VITE_DEMO_*`). Render passes service environment variables to the Docker build as build arguments.
- **After changing a `VITE_*` value,** trigger a new deploy: the value only takes effect when the site is rebuilt.
