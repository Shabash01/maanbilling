# Business Requirements Document (BRD)
## Project: Maan Water Service Station - Business Management System

---

### 1. Document Overview
This document outlines the business requirements for the **Maan Water Service Station Business Management System**, a comprehensive digital solution designed to streamline the operations of a professional vehicle cleaning and detailing facility.

---

### 2. Executive Summary
The Maan Water Service Station requires a unified platform to manage customer interactions, service billing, employee compensation, and financial reporting. The system replaces manual record-keeping with a modern, high-performance web application that ensures data integrity through cloud synchronization.

---

### 3. Business Objectives
*   **Operational Efficiency**: Automate the invoicing process and reduce manual calculation errors.
*   **Financial Accuracy**: Precision tracking of revenues, "held" payments (credit), and operational expenses.
*   **Employee Performance**: Transparent tracking of employee tips, daily salaries, and work history.
*   **Data Security & Persistence**: Maintain a reliable audit trail via Google Sheets integration.
*   **Professionalism**: Provide customers with professional digital/printed invoices and WhatsApp-based receipts.

---

### 4. Target Audience & User Roles
The system supports three primary user categories:

| Role | Access Level | Responsibilities |
| :--- | :--- | :--- |
| **Administrator** | Full Access | Manage system settings, create users, update pricing, view all financial reports. |
| **Manager** | High Access | Supervise billing cycles, manage employee schedules, and track expenses. |
| **Service Provider** | Basic Access | Create invoices, perform services, and manage personal profile details. |

---

### 5. Functional Requirements

#### 5.1 Invoicing and Billing System
*   **Service Selection**: Dynamic selection of Vehicle Type (Car, Bike, SUV, etc.) and Sub-types (Hatchback, Sedan).
*   **Dynamic Pricing**: Automatic fetching of service costs based on vehicle category.
*   **Additional Charges/Discounts**: Ability to add custom charges (e.g., tough stain removal) or loyalty discounts.
*   **Signature Capture**: Integrated digital signature pad for customer verification.
*   **Digital Receipts**: One-click generation of PDF invoices and direct WhatsApp sharing.

#### 5.2 Payment & Collection Management
*   **Held Invoices**: Special handling for company accounts or delayed payments (credit).
*   **Collection Workflow**: Dedicated "Administration" module to track when held payments are settled.
*   **Revenue Summary**: Real-time dashboard showing Pending vs. Collected amounts.

#### 5.3 Employee Management
*   **Tip Management**: Allocation of tips per invoice to one or multiple employees.
*   **Daily Pay Tracking**: Management of daily base salaries and total earnings (Salary + Tips).
*   **Profile Management**: Customizable employee profiles with name, code, contact info, and profile pictures.
*   **User Accounts**: Secure login system with bcrypt encryption for passwords.

#### 5.4 Expense & Financial Tracking
*   **Operational Costs**: Logging of daily expenses (e.g., cleaning chemicals, electricity).
*   **Monthly Items**: Tracking of recurring fixed costs (e.g., rent, insurance).
*   **Visual Analytics**: Charts and graphs representing revenue growth and expense distribution.

#### 5.5 Cloud Synchronization (Backend)
*   **Google Sheets API**: Serverless backend using Google Apps Script.
*   **Bi-directional Sync**: Local data is synchronized to the cloud to prevent data loss and allow multi-device access.

---

### 6. Non-Functional Requirements
*   **User Experience (UX)**: Premium **Glassmorphism** design theme providing a modern, high-tech aesthetic.
*   **Responsiveness**: Fully functional on both desktop (for administration) and tablets/mobiles (for service providers).
*   **Performance**: Fast load times using React's virtual DOM and efficient local storage caching.
*   **Offline Capability**: Basic invoice creation functionality remains available during brief connectivity interruptions.

---

### 7. Technology Stack
*   **Frontend**: React.js, Vanilla CSS, Date-fns.
*   **Back-end**: Google Apps Script (JavaScript).
*   **Storage**: Local Browser Storage + Google Sheets Database.
*   **Security**: Client-side authentication and bcrypt-hashed password storage.

---

### 8. Success Metrics
*   Reduction in average time to generate an invoice.
*   100% accuracy in year-end financial reconciliations via Google Sheets.
*   Improved employee satisfaction through transparent tip and salary tracking.

---
**Version**: 1.1.0
**Last Updated**: January 26, 2026
