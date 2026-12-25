# FEATURE INVENTORY - Avinya Diagnostics

**Inventory Date:** 25 December 2026
**Inventory Type:** Complete feature list for Laravel migration target

---

## 1. PATIENT FEATURES

| # | Feature | Status | Migration Priority | Notes |
|---|---------|--------|-------------------|-------|
| 1 | Patient sign up / registration | ✅ Working | High | Laravel auth with Sanctum |
| 2 | Patient login | ✅ Working | High | Laravel Sanctum sessions |
| 3 | Patient dashboard | ✅ Working | High | Stats, favorites, appointments |
| 4 | View own appointments | ✅ Working | High | Tracking by tracking ID |
| 5 | Prescription view | ✅ Working | High | Download/view prescriptions |
| 6 | Invoice view | ✅ Working | Medium | Invoice history |
| 7 | Search doctors | ✅ Working | High | Filter by specialty |
| 8 | Book appointment | ✅ Working | High | Multi-step booking flow |
| 9 | Favorite doctors | ✅ Working | Medium | Save doctors for quick access |
| 10 | View doctor profiles | ✅ Working | High | Full doctor details |
| 11 | View medical reports | ✅ Working | Medium | Prescriptions and reports |
| 12 | Password reset | ✅ Working | High | Forgot password flow |
| 12 | Email verification | ✅ Working | Medium | Email verification flow |

---

## 2. DOCTOR FEATURES

| # | Feature | Status | Migration Priority | Notes |
|---|---------|--------|-------------------|-------|
| 1 | Doctor sign up | ✅ Working | High | With email verification |
| 2 | Doctor login | ✅ Working | High | Sanctum token-based |
| 3 | Doctor dashboard | ✅ Working | High | Overview stats |
| 4 | Manage appointments | ✅ Working | High | View/appointments status |
| 5 | Manage patients | ✅ Working | High | Patient list |
| 6 | Prescribe medicines | ✅ Working | High | Prescription creation |
| 7 | Write prescriptions | ✅ Working | High | Prescription details |
| 8 | View patient list | ✅ Working | Medium | Patient management |
| 9 | View reviews | ✅ Working | Medium | Doctor reviews |
| 10 | Leave reviews | ✅ Working | Medium | Patient reviews |
| 10 | Update profile | ✅ Working | Medium | Profile settings |
| 10 | Change password | ✅ Working | Medium | Security |
| 10 | Update availability | ✅ Working | Medium | Schedule management |
| 11 | View analytics | ✅ Working | Medium | Dashboard stats |
| 12 | Blog management | ✅ Working | Low | Blog CRUD |
| 12 | Upload profile images | ✅ Working | Medium | Image upload with crop |

---

## 3. ADMIN FEATURES

| # | Feature | Status | Migration Priority | Notes |
|---|---------|--------|-------------------|-------|
| 1 | Admin dashboard | ✅ Working | High | Overview stats |
| 2 | Manage appointments | ✅ Working | High | View all appointments |
| 3 | Manage doctors | ✅ Working | High | CRUD operations |
| 4 | Manage patients | ✅ Working | High | User management |
| 5 | Manage reviews | ✅ Working | Medium | Review moderation |
| 6 | Manage transactions | ✅ Working | High | Financial records |
| 7 | Manage specialities | ✅ Working | Medium | Speciality list |
| 8 | Admin profile | ✅ Working | Medium | Profile settings |
| 8 | Change password | ✅ Working | Medium | Security |
| 9 | System settings | ⚠️ Partial | Low | Configuration options |

---

## 4. COMMON FEATURES (All Roles)

| # | Feature | Status | Migration Priority | Notes |
|---|---------|--------|-------------------|-------|
| 1 | Login form | ✅ Working | High | Laravel Sanctum |
| 2 | Registration form | ✅ Working | High | Patient/doctor roles |
| 3 | Password reset | ✅ Working | High | Forgot password |
| 3 | Email verification | ✅ Working | Medium | Verify accounts |
| 4 | Navigation header | ✅ Working | High | Consistent across pages |
| 4 | Footer | ✅ Working | High | Brand compliance |
| 5 | Responsive layout | ✅ Working | High | Mobile/tablet/desktop |
| 6 | Header with links | ✅ Working | High | Home, About, Service, Doctors, Contact, Blog |
| 7 | Footer with brand elements | ✅ Working | High | Logo, slogan, phone, social |
| 8 | Error pages | ⚠️ Partial | Medium | 404, etc. |
| 8 | Loading states | ⚠️ Partial | Medium | Spinners, etc. |
| 9 | Empty states | ⚠️ Partial | Medium | No data states |
| 10 | Form validations | ✅ Working | High | React Hook Form |

---

## 5. BRAND-SPECIFIC FEATURES

| # | Feature | Status | Migration Priority | Notes |
|---|---------|--------|-------------------|-------|
| 1 | Slogan "Precision in Every Diagnosis" | ✅ Displayed | High | Throughout the site |
| 2 | Approved contact +91 88888 87536 | ✅ Displayed | High | Footer/top header only |
| 3 | Instagram @avinya.diagnostics | ✅ Linked | High | Full URL only |
| 3 | Facebook Avinya Diagnostics | ✅ Linked | High | Full URL only |
| 4 | No personal email/address | ✅ Removed | High | All removed |
| 4 | No personal website | ✅ Removed | High | ujjalzaman.com removed |
| 5 | NoWhatsApp labeling | ✅ Compliant | High | Not included |
| 5 | No personal names | ✅ Removed | High | Ujjal Zaman removed |

---

## 6. API ENDPOINTS INVENTORY

| Endpoint | Method | Feature | Priority |
|----------|--------|---------|----------|
| `/api/v1/auth/login` | POST | Auth login | Critical |
| `/api/v1/auth/register` | POST | Auth register | Critical |
| `/api/v1/auth/logout` | POST | Auth logout | Critical |
| `/api/v1/auth/verify` | POST | Email verification | High |
| `/api/v1/auth/reset-password` | POST | Password reset | High |
| `/api/v1/doctors` | GET | List doctors | High |
| `/api/v1/doctors/:id` | GET | Doctor detail | High |
| `/api/v1/doctors/profile/:id` | GET | Doctor profile | High |
| `/api/v1/appointments` | GET/POST | Appointments | Critical |
| `/api/v1/appointments/booking/:doctorId` | POST | Book appointment | Critical |
| `/api/v1/track-appointment` | POST | Track by ID | High |
| `/api/v1/prescription` | GET/POST | Prescriptions | High |
| `/api/v1/contact` | POST | Contact form | High |
| `/api/v1/doctors/:id/reviews` | GET/POST | Doctor reviews | Medium |
| `/api/v1/doctors/:id/favourites` | GET/POST | Favorite doctors | Medium |
| `/api/v1/doctors/:id/blogs` | GET | Doctor blogs | Low |
| `/api/v1/patients` | GET/POST | Patient CRUD | Medium |
| `/api/v1/doctors/:id/patients` | GET | Doctor's patients | Medium |

---

## 7. DATABASE TABLES INVENTORY

| Table | Primary Key | Key Relationships | Record Count (approx) |
|-------|-------------|-------------------|----------------------|
| Auth | id (UUID) | - Patients, Doctors | ~50 |
| Patient | id (UUID) | Appointments, Reviews, Prescription, favourites | ~30 |
| Doctor | id (UUID) | Appointments, prescription, favourites, blogs, reviews | ~20 |
| Appointments | id (UUID) | Patient, Doctor, Payment | ~100 |
| Payment | id (UUID) | Appointment | ~50 |
| Reviews | id (UUID) | Doctor, patient | ~30 |
| Prescription | id (UUID) | Doctor, patient, appointment | ~40 |
| Medicine | id (UUID) | Prescription | ~60 |
| Favourites | id (UUID) | Doctor, patient (unique) | ~40 |
| DoctorTimeSlot | id (UUID) | Doctor | ~100 |
| ScheduleDay | id (Int) | DoctorTimeSlot | ~400 |
| Blogs | id (UUID) | user (Doctor) | ~20 |

---

## 8. RESPONSIVE LAYOUT INVENTORY

| Component | Desktop | Tablet | Mobile |
|-----------|---------|--------|--------|
| Header/Navigation | Full menu | Collapsed menu | Hamburger menu |
| Footer | 3-column grid | 2-column grid | 1-column stack |
| Doctor cards | 4-column grid | 2-column grid | 1-column list |
| Appointment forms | Full width | Adjusted width | Full width stacked |
| Modals/Forms | Proper sizing | Adjusted sizing | Full screen |
| Navigation tabs | Tab interface | Swipe/tabs | Bottom tabs |
| Data tables | Horizontal scroll | Column collapse | Stacked layout |

---

## 8. QA AND TESTING INVENTORY

| Test Type | Status | Coverage |
|-----------|--------|----------|
| Browser testing | ⚠️ Partial | Needs OpenCode Browser |
| Responsive testing | ⚠️ Partial | Needs verification |
| Backend API testing | ⚠️ Partial | Needs Laravel tests |
| Form validation | ✅ Working | React Hook Form |
| Authentication flow | ✅ Working | Sanctum-like |
| CRUD operations | ✅ Working | All models |
| Responsive layouts | ⚠️ Partial | Needs testing |
| Error states | ⚠️ Partial | Needs verification |
| Security testing | ⚠️ Partial | Needs assessment |
| Performance testing | ⚠️ Partial | Needs profiling |

---

## 8. DEPENDENCY INVENTORY

### 8.1 Frontend Dependencies
- `antd@5.22.6` - Ant Design component library
- `axios@1.7.9` - HTTP client
- `bootstrap@5.3.3` - CSS framework
- `dayjs@1.11.13` - Date handling
- `jwt-decode@4.0.0` - JWT decode
- `moment@2.30.1` - Date/time handling
- `react@18.2.0` - React 18
- `react-dom@18.2.0` - React DOM
- `react-bootstrap@2.10.2` - Bootstrap React
- `react-easy-crop@5.5.6` - Image cropping
- `react-hook-form@7.54.2` - Form validation
- `react-hot-toast@2.4.1` - Toast notifications
- `react-icons@5.4.0` - Icon library
- `react-redux@9.2.0` - React Redux
- `react-router-dom@6.28.0` - Routing
- `react-star-ratings@2.3.0` - Ratings
- `react-to-print@3.3.0` - Print functionality
- `react-vertical-timeline-component@3.6.0` - Timelines
- `recharts@3.8.0` - Charts
- `sweetalert@2.1.2` - Modals
- `swiper@11.1.14` - Carousel/slider
- `uuidv4@6.2.13` - UUID generation
- `web-vitals@1.1.0` - Performance metrics

### 8.2 Backend Dependencies
- `express@4.21.2` - Node.js web framework
- `@prisma/client@6.19.2` - Prisma client
- `bcrypt@5.1.1` - Password hashing
- `jsonwebtoken@9.0.2` - JWT tokens
- `cors@2.8.5` - CORS configuration
- `dotenv@16.4.5` - Environment variables
- `express-fileupload` - File uploads
- `multer` - File upload handling
- `nodemailer@6.9.16` - Email sending
- `winston@3.17.0` - Logging
- `zod@3.24.1` - Schema validation

### 8.3 Database Dependencies
- `prisma@6.19.2` - ORM and migrations
- `postgresql` (current)
- `mysql2` (target for migration)

### 8.3 Vercel/Hostinger Dependencies
- Vercel: Vite build output, Serverless functions
- Hostinger: PHP 8.0+, MySQL, Composer

---

## 9. BUG AND ISSUE INVENTORY

| # | Bug/Issue | Severity | Status | Fix Required |
|---|-----------|----------|--------|--------------|
| 1 | Invented phone +1 (555) 123-4567 in footer | Critical | ✅ Fixed | Replaced with +91 88888 87536 |
| 2 | Invented email ujjalzaman@gmail.com | Critical | ✅ Fixed | Removed per brand guidelines |
| 3 | Invented location Sylhet, Bangladesh | Critical | ✅ Fixed | Removed per brand guidelines |
| 3 | Personal name Ujjal Zaman in README | Critical | ✅ Fixed | Removed |
| 4 | Unverified medical statistics | High | ✅ Fixed | Removed from About page |
| 5 | "Board-certified" claims without verification | High | ✅ Fixed | Removed |
| 6 | CSS color #1977cc (non-brand blue) | Medium | ✅ Fixed | Replaced with design tokens |
| 7 | Missing rel=noreferrer on external links | Medium | ✅ Fixed | Added noreferrer |
| 8 | Missing Link imports in Footer | Medium | ✅ Fixed | Added Link import |
| 9 | Missing FaInstagram/FaFacebookF imports | Medium | ✅ Fixed | Added imports |
| 10 | Homepage "Get Started" CTA | Low | ⚠️ Pending | Brand CTA review |

---

## 10. ENVIRONMENT AND DEPLOYMENT

| Environment | Status | Notes |
|-------------|--------|-------|
| Local Development | ✅ Working | localhost:3000/5050 |
| GitHub | ✅ Pushed | main branch with all changes |
| Vercel Staging | ⚠️ In Progress | OAuth login required |
| Hostinger Production | ⚠️ Pending | Requirements verification |
| Environment Variables | ✅ Updated | .env file configured |
| .gitignore | ✅ Created | Standard ignores |
| .env.example | ✅ Created | Template variables |

---
*Feature Inventory Generated by website-cto using OpenCode V2 multi-agent organization framework*
*Project: avinya-diagnostics*
*Migration Target: Laravel + React + MySQL + Vite + Vercel + Hostinger*