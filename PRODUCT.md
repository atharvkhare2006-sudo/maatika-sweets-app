# Product

<!-- impeccable:product-schema 1 -->

## Platform

android

## Stack

React + Vite (TypeScript) wrapped with Capacitor for Android, backed by Java Spring Boot REST API and MySQL (XAMPP MariaDB/MySQL compatible).

## Users

- **Primary customers:** Busy families, festival gift buyers, Maharashtrians living away from home, and corporate offices in Indore placing single or bulk festive orders.
- **Admin / Founder:** Atharv Khare (SICA College Indore) managing menu items, pricing, offers, stock, and order statuses via a web admin panel.

## Product Purpose

Deliver fresh, authentic, small-batch Maharashtrian sweets and snacks (Puran Poli, Modak, Anarse, Chakli, Shankarpali, Bhakarwadi) and Maharashtra gift boxes with transparent batch dates, homemade kitchen hygiene trust, dynamic-amount UPI QR checkout, and authentic thermal-printer style PDF receipts.

## Positioning

Authentic homemade Maharashtrian classics made in small daily batches, sealed and batch-dated under one dedicated brand—distinct from mass-manufactured snacks and generic food marketplaces like Swiggy or Zomato.

## Operating Context

- Previewed on Windows using Vite web browser and Android Studio Emulator via Capacitor (`android/`).
- Live web Admin Dashboard syncs menu, pricing, offers, and order status updates via Java Spring Boot + MySQL directly to the customer app.

## Capabilities and Constraints

- Dynamic `upi://pay` QR codes pre-filled with the exact server-computed order total.
- Vector thermal-printer receipt PDF downloads formatted like real POS slips.
- Server-side price, 3rd-order 10% loyalty discount, promo discount, and delivery fee calculation.
- Role-based authentication (`CUSTOMER` and `ADMIN`) with BCrypt password hashing and JWT bearer tokens.
- Default local configuration (`localhost:3306`, `maatika_db`) during development; production deployment requires HTTPS hosting, rotated secrets, and merchant UPI verification.

## Brand Commitments

- **Name:** Maati Ka Sweets and Snacks (*"A taste of Maharashtra, all year round"*)
- **Founder & College:** Atharv Khare · SICA College Indore · BCA 2nd Year · Session 2026–27
- **Visual Structure:** Layout, card geometry, micro-animations, and 5-tab navigation modeled on the supplied food-delivery UI reel while replacing all content with Maati Ka products and presenting a modern identity distinct from Swiggy/Zomato.
