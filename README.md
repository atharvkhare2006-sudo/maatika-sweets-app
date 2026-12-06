# Maati Ka Sweets and Snacks

**A taste of Maharashtra, all year round** — Mobile-first Android & Web storefront + Founder Admin Console for small-batch authentic Maharashtrian sweets, snacks (faral), and festive gift boxes.

## Project Structure

- `database/` — `schema.sql` & `seed.sql` (MySQL 8 / XAMPP MariaDB 10.4 compatible)
- `backend/` — Java 17 Spring Boot 3.3 REST API (BCrypt + JWT auth, role-based Admin CRUD, server-side pricing & 3rd-order 10% loyalty calculation, dynamic UPI QR URI generation)
- `frontend/` — React 18 + Vite + TypeScript customer app & Web Admin Panel (`/admin` view toggle) + dynamic UPI QR (`qrcode`) + 80mm thermal POS receipt PDF (`jspdf`)
- `frontend/android/` — Capacitor Android project ready to open in Android Studio

## 1. Frontend Preview (Node.js 20+)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.
- **Demo Customer:** `guest@maatika.in` / `MaatiUser@2026`
- **Founder Admin:** `admin@maatika.in` / `MaatiAdmin@2026`

## 2. Database Setup (XAMPP MySQL / MariaDB)

1. Start **MySQL** in XAMPP Control Panel (port `3306`).
2. Import schema and seed data:

```powershell
C:\xampp\mysql\bin\mysql.exe -u root < database\schema.sql
C:\xampp\mysql\bin\mysql.exe -u root < database\seed.sql
```

## 3. Java Spring Boot Backend (Requires JDK 17 + Maven)

```powershell
cd backend
mvn spring-boot:run
```

Default local settings connect to `jdbc:mysql://localhost:3306/maatika_db` (`user: root`, empty password). Override credentials in production via environment variables:
- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_USE_SSL=true`
- `JWT_SECRET` (32+ char secret)
- `MAATIKA_UPI_VPA` (your verified business UPI ID)
- `CORS_ALLOWED_ORIGINS`

## 4. Android Studio Emulator Preview (Capacitor)

```powershell
cd frontend
npm run cap:sync
npx cap open android
```

In the Android Emulator, the app targets the Windows Spring Boot server at `http://10.0.2.2:8080` by default (editable in Profile -> Spring Boot API Endpoint).

## Production & Publishing Checklist

1. Host the Spring Boot API over **HTTPS** (`https://api.yourdomain.com`) and build the frontend with `VITE_API_BASE_URL=https://api.yourdomain.com`.
2. Set `SEED_ENABLED=false` (or rotate `SEED_ADMIN_PASSWORD`) and provide a strong `JWT_SECRET` and MySQL password.
3. Configure your verified business UPI VPA (`MAATIKA_UPI_VPA`) and payment gateway / UTR verification workflow.
4. Generate a signed release `.aab` / `.apk` in Android Studio before publishing.
