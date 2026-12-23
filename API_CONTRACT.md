# EduPay MVP — Day-1 API Contract (Frontend <-> Backend)

Base URL: `NEXT_PUBLIC_API_URL` (set this to your deployed backend URL in Render).

All monetary amounts are integers in **Kobo** (`100 kobo = ₦1`).
All timestamps are ISO-8601 strings.

---

## 1. Public Endpoints

### `GET /api/associations`
Returns active associations for the Student Checkout selector (`/`).

**Response `200 OK`**
```json
{
  "associations": [
    {
      "id": "assoc-csc-001",
      "name": "National Association of Computer Science Students (NACOSS)",
      "type": "DEPARTMENT",
      "duesAmountKobo": 500000,
      "platformFeeKobo": 20000,
      "academicSession": "2026/2027",
      "isActive": true
    }
  ]
}
```

### `POST /api/checkout/initialize`
Initializes a split-payment checkout session and returns the hosted gateway checkout URL.

**Request**
```json
{
  "institutionName": "University of Lagos (UNILAG)",
  "associationId": "assoc-csc-001",
  "studentMatricNo": "2345",
  "studentName": "Amina Bello",
  "studentEmail": "amina.bello@university.edu.ng",
  "studentLevel": "300L",
  "academicSession": "2026/2027"
}
```

**Response `200 OK`**
```json
{
  "reference": "EDP-2026-8F3A19C2",
  "checkoutUrl": "https://checkout.paystack.com/...",
  "breakdown": {
    "duesAmountKobo": 500000,
    "platformFeeKobo": 20000,
    "gatewayFeeKobo": 18071,
    "totalPaidKobo": 538071
  }
}
```

### `GET /api/verify?query=<reference_or_matric>`
Verifies payment status by receipt reference or student matric number.

**Response `200 OK`**
```json
{
  "found": true,
  "transaction": {
    "reference": "EDP-2026-8F3A19C2",
    "status": "SUCCESS",
    "academicSession": "2026/2027",
    "studentMatricNo": "2345",
    "studentName": "Amina Bello",
    "studentEmail": "amina.bello@university.edu.ng",
    "studentLevel": "300L",
    "associationId": "assoc-csc-001",
    "associationName": "National Association of Computer Science Students (NACOSS)",
    "associationType": "DEPARTMENT",
    "duesAmountKobo": 500000,
    "platformFeeKobo": 20000,
    "gatewayFeeKobo": 18071,
    "totalPaidKobo": 538071,
    "paidAt": "2026-12-22T11:20:00.000Z"
  }
}
```

If not found:
```json
{
  "found": false,
  "transaction": null
}
```

### `GET /api/receipts/:reference/download`
Streams `application/pdf` with `Content-Disposition: attachment; filename="EduPay-Receipt-<reference>.pdf"`.

---

## 2. Authentication

### `POST /api/auth/login`
**Request**
```json
{
  "email": "president@nacoss.edu.ng",
  "password": "********"
}
```

**Response `200 OK`**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "usr-exec-01",
    "name": "Chinedu Okafor",
    "email": "president@nacoss.edu.ng",
    "role": "EXECUTIVE",
    "associationId": "assoc-csc-001",
    "associationName": "National Association of Computer Science Students (NACOSS)"
  }
}
```

---

## 3. Executive Portal (Protected: `EXECUTIVE` or `SUPER_ADMIN`)

### `GET /api/executive/transactions?level=&session=&search=`
**Response `200 OK`**
```json
{
  "summary": {
    "totalPaidCount": 142,
    "totalDuesCollectedKobo": 71000000,
    "associationName": "National Association of Computer Science Students (NACOSS)",
    "currentSession": "2026/2027"
  },
  "transactions": [
    {
      "reference": "EDP-2026-8F3A19C2",
      "status": "SUCCESS",
      "academicSession": "2026/2027",
      "studentMatricNo": "2345",
      "studentName": "Amina Bello",
      "studentEmail": "amina.bello@university.edu.ng",
      "studentLevel": "300L",
      "associationId": "assoc-csc-001",
      "associationName": "National Association of Computer Science Students (NACOSS)",
      "associationType": "DEPARTMENT",
      "duesAmountKobo": 500000,
      "platformFeeKobo": 20000,
      "gatewayFeeKobo": 18071,
      "totalPaidKobo": 538071,
      "paidAt": "2026-12-22T11:20:00.000Z"
    }
  ]
}
```

### `GET /api/executive/export?level=&session=&search=`
Returns `text/csv` attachment for Excel-compatible clearance list download.

---

## 4. Super-Admin Portal (Protected: `SUPER_ADMIN`)

### `GET /api/admin/overview`
**Response `200 OK`**
```json
{
  "stats": {
    "totalAssociations": 4,
    "totalSuccessfulTransactions": 318,
    "cumulativeVolumeKobo": 159000000,
    "starterLimitKobo": 2000000000,
    "platformRevenueKobo": 6360000
  },
  "associations": [
    {
      "id": "assoc-csc-001",
      "name": "National Association of Computer Science Students (NACOSS)",
      "type": "DEPARTMENT",
      "bankCode": "058",
      "accountNumber": "0123456789",
      "accountName": "NACOSS UNILAG CHAPTER",
      "subaccountCode": "ACCT_xxxxxxxxx",
      "duesAmountKobo": 500000,
      "platformFeeKobo": 20000,
      "academicSession": "2026/2027",
      "isActive": true
    }
  ]
}
```

### `POST /api/admin/associations`
**Request**
```json
{
  "name": "Faculty of Science Students Association",
  "type": "FACULTY",
  "bankCode": "058",
  "accountNumber": "0123456789",
  "duesAmountKobo": 350000,
  "platformFeeKobo": 20000,
  "academicSession": "2026/2027"
}
```

**Response `201 Created`**
Returns the newly created association object (including verified `accountName` and `subaccountCode`).

### `PATCH /api/admin/associations/:id`
Toggles an association's active/inactive status on Student Checkout.

**Request**
```json
{
  "isActive": false
}
```

**Response `200 OK`**
Returns the updated association object.
