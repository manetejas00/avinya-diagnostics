# API DOCUMENTATION - Avinya Diagnostics

**Document Date:** 25 December 2026  
**API Version:** v1  
**Base URL:** `https://<environment>/api/v1`  
**Authentication:** Laravel Sanctum (token-based)  

---

## 1. AUTHENTICATION

### 1.1 Auth Token Management

**Obtaining Token:**
```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "token": "sanctum-token-string",
  "user": {
    "id": "uuid",
    "name": "Full Name",
    "email": "user@example.com",
    "role": "patient|doctor|admin"
  }
}
```

**Using Token:**
```http
Authorization: Bearer <token>
```

**Refreshing Token:**
```http
POST /api/v1/auth/refresh
Content-Type: application/json
Authorization: Bearer <token>
```

### 1.2 Protected Endpoints

All endpoints below require `Authorization: Bearer <token>` header unless marked otherwise.

---

## 2. AUTH ENDPOINTS

### 2.1 Login

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/auth/login` | Patient/dctor login | No |
| Request Body | `{ "email": "string", "password": "string" }` | | |
| Response | `200: { token, user }` | Login successful | |
| | `401: { message }` | Invalid credentials | |

### 2.2 Register

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/auth/register` | Patient registration | No |
| Request Body | `{ "name": "string", "email": "string", "password": "string", "role": "patient|doctor" }` | | |
| Response | `201: { token, user }` | Registration successful | |
| | `422: { errors }` | Validation failed | |

### 2.3 Logout

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/auth/logout` | User logout | Yes |
| Response | `204: No Content` | Logout successful | |
| | `401: { message }` | Invalid/expired token | |

### 2.4 Email Verification

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/auth/verify-email` | Mark email as verified | Yes |
| Response | `200: { message }` | Email verified | |
| | `400: { message }` | Already verified or invalid | |

### 2.5 Password Reset - Send Link

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/auth/password/email` | Send password reset link | No |
| Request Body | `{ "email": "string" }` | | |
| Response | `200: { message }` | Reset link sent | |
| | `404: { message }` | Email not found | |

### 2.6 Password Reset - Reset Password

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/auth/password/reset` | Reset password with token | No |
| Request Body | `{ "token": "string", "email": "string", "password": "string", "password_confirmation": "string" }` | | |
| Response | `200: { message }` | Password reset successful | |
| | `400: { message }` | Invalid token or validation failed | |

---

## 3. DOCTOR ENDPOINTS

### 3.1 List Doctors

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| GET | `/doctors` | List all doctors with pagination | Yes | 60/min |
| Query Parameters | `page` (default: 1), `per_page` (default: 15), `specialization` (filter), `verified` (filter) | | |
| Response | `200: { data: [...], meta: { page, per_page, total, last_page } }` | | |

### 3.2 Doctor Detail

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| GET | `/doctors/{id}` | Get doctor by ID | Yes | 60/min |
| URL Parameters | `id`: UUID | | |
| Response | `200: { data: doctor }` | Doctor details returned | |
| | `404: { message }` | Doctor not found | |

### 3.3 Doctor Profile

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| GET | `/doctors/{id}/profile` | Get doctor profile with details | Yes | 60/min |
| URL Parameters | `id`: UUID | | |
| Response | `200: { data: profile }` | Profile with all fields | |
| | `404: { message }` | Profile not found | |

### 3.4 Add/Remove Favorites

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| POST | `/doctors/{id}/favourites` | Add doctor to favorites | Yes | 30/min |
| URL Parameters | `id`: UUID | | |
| Response | `200: { data: favorite, message: "Added to favorites" }` | | |
| | `409: { message }` | Already in favorites (depending on implementation) | |

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| DELETE | `/doctors/{id}/favourites` | Remove doctor from favorites | Yes | 30/min |
| URL Parameters | `id`: UUID | | |
| Response | `200: { message: "Removed from favorites" }` | | |
| | `404: { message }` | Not in favorites | |

### 3.5 Doctor Reviews

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| GET | `/doctors/{id}/reviews` | Get all reviews for doctor | Yes | 60/min |
| URL Parameters | `id`: UUID | | |
| Query Parameters | `page`, `per_page`, `star` (filter) | | |
| Response | `200: { data: [...], meta: pagination }` | Reviews list | |
| | `404: { message }` | Doctor not found | |

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| POST | `/doctors/{id}/reviews` | Add new review | Yes | 10/min |
| URL Parameters | `id`: UUID | | |
| Request Body | `{ "patient_id": "uuid", "description": "string", "star": "1-5", "is_recommended": "boolean" }` | | |
| Response | `201: { data: review }` | Review created | |
| | `422: { errors }` | Validation failed | |

### 3.6 Doctor Blogs

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| GET | `/doctors/{id}/blogs` | Get all blogs for doctor | Yes | 60/min |
| URL Parameters | `id`: UUID | | |
| Query Parameters | `page`, `per_page` | | |
| Response | `200: { data: [...], meta: pagination }` | Blogs list | |
| | `404: { message }` | Doctor not found | |

---

## 4. PATIENT ENDPOINTS

### 4.1 Patient Profile

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| GET | `/patients/profile` | Get current patient profile | Yes | 60/min |
| Response | `200: { data: patient }` | Patient profile details | |
| | `404: { message }` | Patient not found | |

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| PUT | `/patients/profile` | Update patient profile | Yes | 30/min |
| Request Body | `{ "first_name": "string", "last_name": "string", "phone": "string", "date_of_birth": "date", "blood_group": "string", "gender": "male|female|other", "address": "string" }` | | |
| Response | `200: { data: patient }` | Profile updated | |
| | `422: { errors }` | Validation failed | |

### 4.2 Favorite Doctors

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| GET | `/patients/favourites` | Get all favorite doctors | Yes | 30/min |
| Response | `200: { data: [...], count: number }` | Favorite doctors list | |

### 4.3 Appointment History

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| GET | `/patients/appointments` | Get patient's appointment history | Yes | 30/min |
| Query Parameters | `page`, `per_page`, `status` (filter) | | |
| Response | `200: { data: [...], meta: pagination }` | Appointments list | |

### 4.4 Prescription History

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| GET | `/patients/prescriptions` | Get patient's prescriptions | Yes | 30/min |
| Query Parameters | `page`, `per_page` | | |
| Response | `200: { data: [...], meta: pagination }` | Prescriptions list | |

---

## 5. APPOINTMENT ENDPOINTS

### 5.1 List Appointments

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| GET/POST | `/appointments` | List or create appointments | Yes | 30/min |
| Query Parameters (GET) | `page`, `per_page`, `status`, `doctor_id`, `patient_id` | | |
| Request Body (POST) | See below | | |
| Response (GET 200) | `{ data: [...], meta: pagination }` | Appointments list | |
| Response (POST 201) | `{ data: appointment }` | Appointment created | |

**POST Request Body:**
```json
{
  "doctor_id": "uuid",
  "tracking_id": "string (optional, auto-generated)",
  "first_name": "string",
  "last_name": "string",
  "email": "string",
  "phone": "string",
  "address": "string",
  "description": "string",
  "schedule_date": "YYYY-MM-DD",
  "schedule_time": "HH:MM",
  "reason_for_visit": "string",
  "patient_type": "new|returning",
  "is_follow_up": "boolean"
}
```

### 5.2 Book Appointment

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| POST | `/appointments/booking/{doctorId}` | Book appointment with doctor | Yes | 10/min |
| URL Parameters | `doctorId`: UUID | | |
| Request Body | `{ "patient_name": "string", "patient_email": "string", "patient_phone": "string", "schedule_date": "YYYY-MM-DD", "schedule_time": "HH:MM", "reason_for_visit": "string" }` | | |
| Response | `201: { data: appointment, tracking_id: string }` | Appointment booked | |
| | `409: { message }` | Time slot not available | |
| | `422: { errors }` | Validation failed | |

### 5.3 Track Appointment

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| POST | `/appointments/track` | Track appointment by tracking ID | Yes | 30/min |
| Request Body | `{ "tracking_id": "string" }` | | |
| Response | `200: { data: appointment }` | Appointment details returned | |
| | `404: { message }` | Appointment not found | |

---

## 6. PRESCRIPTION ENDPOINTS

### 6.1 List Prescriptions

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| GET/POST | `/prescription` | List or create prescriptions | Yes | 30/min |
| Query Parameters (GET) | `page`, `per_page`, `doctor_id`, `patient_id` | | |
| Response (GET 200) | `{ data: [...], meta: pagination }` | Prescriptions list | |
| Response (POST 201) | `{ data: prescription }` | Prescription created | |

### 6.2 Prescription Detail

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| GET | `/prescription/{id}` | Get prescription by ID | Yes | 30/min |
| URL Parameters | `id`: UUID | | |
| Response | `200: { data: prescription }` | Prescription details | |
| | `404: { message }` | Prescription not found | |

### 6.3 Prescription Medicines

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| GET | `/prescription/{id}/medicines` | Get all medicines for prescription | Yes | 30/min |
| URL Parameters | `id`: UUID | | |
| Response | `200: { data: [...], count: number }` | Medicines list | |

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| POST | `/prescription/{id}/medicines` | Add medicine to prescription | Yes | 30/min |
| URL Parameters | `id`: UUID | | |
| Request Body | `{ "medicine": "string", "dosage": "string", "frequency": "string", "duration": "string" }` | | |
| Response | `201: { data: medicine }` | Medicine added | |
| | `422: { errors }` | Validation failed | |

---

## 7. REVIEW ENDPOINTS

### 7.1 List Reviews

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| GET | `/reviews` | Get all reviews with pagination | Yes | 30/min |
| Query Parameters | `page`, `per_page`, `doctor_id` (filter), `patient_id` (filter), `star` (filter) | | |
| Response | `200: { data: [...], meta: pagination }` | Reviews list | |

### 7.2 Review Detail

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| GET | `/reviews/{id}` | Get review by ID | Yes | 30/min |
| URL Parameters | `id`: UUID | | |
| Response | `200: { data: review }` | Review details | |
| | `404: { message }` | Review not found | |

---

## 8. CONTACT ENDPOINT

### 8.1 Contact Form

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| POST | `/contact` | Submit contact form | No | 5/min |
| Request Body | `{ "name": "string", "email": "string", "subject": "string", "message": "string" }` | | |
| Response | `200: { data: { message_id }, message: "Message sent successfully" }` | Message sent | |
| | `422: { errors }` | Validation failed | |
| | `403: { message }` | Rate limit exceeded (5/min) | |

**Contact Form Validation:**
- `name`: required, string, max 255 characters
- `email`: required, string, email format, max 255 characters
- `subject`: required, string, max 255 characters
- `message`: required, string, min 10 characters, max 1000 characters

---

## 9. PAYMENT/TRANSACTION ENDPOINTS

### 9.1 List Transactions

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| GET/POST | `/transactions` | List transactions | Yes | 30/min |
| Query Parameters | `page`, `per_page`, `status`, `appointment_id` (filter) | | |
| Response | `200: { data: [...], meta: pagination }` | Transactions list | |

### 9.2 Transaction Detail

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| GET | `/transactions/{id}` | Get transaction by ID | Yes | 30/min |
| URL Parameters | `id`: UUID | | |
| Response | `200: { data: transaction }` | Transaction details | |
| | `404: { message }` | Transaction not found | |

---

## 10. RATE LIMITING

| Endpoint | Limit | Window |
|----------|-------|--------|
| Auth endpoints (`/auth/*`) | 10 requests/min | per IP |
| Doctor endpoints (`/doctors/*`) | 60 requests/min | per IP |
| Patient endpoints (`/patients/*`) | 30 requests/min | per IP |
| Appointment endpoints (`/appointments/*`) | 30 requests/min | per IP |
| Contact endpoint (`/contact`) | 5 requests/min | per IP |
| General API | 100 requests/min | per IP |

**Rate Limit Headers:**
```
X-RateLimit-Limit: 60
X-RateLimit-Remaining: 59
X-RateLimit-Reset: 1640995200
```

---

## 11. ERROR RESPONSE FORMAT

### 11.1 Validation Error

```http
HTTP/1.1 422 Unprocessable Entity
Content-Type: application/json

{
  "message": "Validation errors",
  "errors": {
    "email": ["The email field must be a valid email address."],
    "password": ["The password field is required."]
  }
}
```

### 11.2 Not Found Error

```http
HTTP/1.1 404 Not Found
Content-Type: application/json

{
  "message": "Resource not found",
  "error": "The requested resource could not be found."
}
```

### 11.3 Unauthorized Error

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{
  "message": "Unauthenticated",
  "error": "Your personal token must be provided to request this resource."
}
```

### 11.4 Forbidden Error

```http
HTTP/1.1 403 Forbidden
Content-Type: application/json

{
  "message": "Forbidden",
  "error": "You do not have sufficient access to this resource."
}
```

### 11.5 Server Error

```http
HTTP/1.1 500 Internal Server Error
Content-Type: application/json

{
  "message": "Something went wrong",
  "error": "An unexpected error occurred during your request."
}
```

---

## 12. API STATUS CODES

| Code | Meaning | Usage |
|------|---------|-------|
| 200 | OK | Successful GET request |
| 201 | Created | Successful POST/PUT request creating new resource |
| 204 | No Content | Successful DELETE request |
| 400 | Bad Request | Invalid request format or validation failed |
| 401 | Unauthenticated | Missing or invalid auth token |
| 403 | Forbidden | Authenticated but not authorized for this resource |
| 422 | Unprocessable Entity | Validation failed |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Unexpected server error |

---

## 13. CORS CONFIGURATION

**Laravel CORS Configuration (`config/cors.php`):**

```php
return [

    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['*'],

    'allowed_origins' => [
        'http://localhost:3000',
        'http://127.0.0.1:3000',
        'http://192.168.1.*:3000',  // Network access
        'https://<vercel-staging-url>.vercel.app',
        'https://<production-domain>.com',
    ],

    'allowed_headers' => ['*'],

    'exposed_headers' => ['X-RateLimit-Limit', 'X-RateLimit-Remaining', 'X-RateLimit-Reset'],

    'max_age' => 0,

    'supports_credentials' => true,
];
```

---

## 14. API QUICK REFERENCE TABLE

| Category | Endpoint | Method | Auth | Description |
|----------|----------|--------|------|-------------|
| Auth | `/auth/login` | POST | No | Login |
| Auth | `/auth/register` | POST | No | Register |
| Auth | `/auth/logout` | POST | Yes | Logout |
| Auth | `/auth/verify-email` | POST | Yes | Verify email |
| Doctors | `/doctors` | GET | Yes | List doctors |
| Doctors | `/doctors/{id}` | GET | Yes | Doctor detail |
| Doctors | `/doctors/{id}/profile` | GET | Yes | Doctor profile |
| Doctors | `/doctors/{id}/favourites` | POST/DELETE | Yes | Favorites |
| Doctors | `/doctors/{id}/reviews` | GET/POST | Yes | Reviews |
| Patients | `/patients/profile` | GET/PUT | Yes | Patient profile |
| Patients | `/patients/favourites` | GET | Yes | Favorite doctors |
| Appointments | `/appointments` | GET/POST | Yes | Appointments |
| Appointments | `/appointments/booking/{id}` | POST | Yes | Book appointment |
| Appointments | `/appointments/track` | POST | Yes | Track by ID |
| Prescription | `/prescription` | GET/POST | Yes | Prescriptions |
| Prescription | `/prescription/{id}` | GET | Yes | Prescription detail |
| Contact | `/contact` | POST | No | Contact form |
| Transactions | `/transactions` | GET/POST | Yes | Transactions |
| Reviews | `/reviews` | GET | Yes | Reviews list |

---

## 15. DEVELOPMENT NOTES

### 13.1 API Client Setup (React/Axios)

```javascript
// src/services/api.js
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
```

### 13.2 Error Handling in React

```javascript
// Example form submission with error handling
const handleSubmit = async (data) => {
  try {
    const response = await api.post('/contact', data);
    console.log('Success:', response.data.message);
    // Show success message
  } catch (error) {
    if (error.response) {
      // Validation errors
      console.error('Validation errors:', error.response.data.errors);
      // Show error messages to user
    } else if (error.request) {
      // No response received
      console.error('No response received');
    } else {
      // Error during request setup
      console.error('Request error:', error.message);
    }
    // Show generic error message
  }
};
```

### 13.3 Authentication State Management

```javascript
// src/context/AuthContext.jsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);

  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    if (storedToken) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
    }
  }, []);

  const login = async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    const { token, user } = response.data;
    setToken(token);
    setUser(user);
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
  };

  const logout = () => {
    api.post('/auth/logout').then(() => {
      setToken(null);
      setUser(null);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    });
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
```

### 13.4 Protected Route Example

```javascript
// src/routes/protected.js
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = () => {
  const { user, token } = useAuth();

  if (!token) {
    return <Navigate to="/login" />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
```

---

*API Documentation Generated by website-cto using OpenCode V2 multi-agent organization framework (sections 50-95)*  
*Project: avinya-diagnostics*  
*Migration: Laravel + React + MySQL + Vite + Vercel + Hostinger*  
*Generated: 25 December 2026*