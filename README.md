# Maan Water Service Station - Billing Application

A comprehensive billing application for Maan Water Service Station that supports all road vehicle types.

## Features

- **Vehicle Types**: Support for all road vehicles including motorcycles, cars, SUVs, pickup trucks, vans, small/medium/large trucks, semi trucks, buses, and RVs
- **Service Selection**: Multiple service options including basic wash, premium wash, full service, detailing, underbody wash, engine clean, and hand wax
- **Dynamic Pricing**: Pricing automatically adjusts based on vehicle type and selected services
- **Invoice Generation**: Professional invoice generation with customer and vehicle details
- **Service History**: Track all past invoices with search and sort functionality
- **Print & Download**: Print invoices or download as text files
- **Local Storage**: All invoices are saved locally in your browser
- **Logo Support**: Add your company logo to display in the header and invoices

## Logo Setup

1. Place your logo image file in the `public` folder
2. Name the file `logo.png` (or update the code to use your filename)
3. Supported formats: PNG, JPG, SVG
4. Recommended size: 200x200 pixels or larger (will be automatically resized)

The logo will appear in:
- Main application header
- Invoice header (when viewing/printing invoices)

## Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open your browser and navigate to `http://localhost:3000`

## Usage

1. **Create New Invoice**:
   - Fill in customer information (name is required)
   - Select vehicle type
   - Choose one or more services
   - Add optional notes
   - Click "Generate Invoice"

2. **View Invoice**:
   - After generating, the invoice will be displayed
   - You can print or download the invoice
   - Click "New Invoice" to create another

3. **Service History**:
   - View all past invoices
   - Search by customer name, phone, email, license plate, or invoice number
   - Sort by date, customer, or total amount
   - Click on any invoice to view details

## Technologies Used

- React 18
- Vite
- date-fns for date formatting
- CSS3 for styling

## Project Structure

```
billing_app/
├── public/
│   ├── logo.png (add your logo here)
│   └── README_LOGO.md
├── src/
│   ├── components/
│   │   ├── BillingForm.css
│   │   ├── BillingForm.jsx
│   │   ├── EmployeeImage.jsx
│   │   ├── EmployeeManagement.css
│   │   ├── EmployeeManagement.jsx
│   │   ├── EmployeeProfileManagement.css
│   │   ├── EmployeeProfileManagement.jsx
│   │   ├── InvoiceDisplay.css
│   │   ├── InvoiceDisplay.jsx
│   │   ├── ServiceHistory.css
│   │   └── ServiceHistory.jsx
│   │
│   ├── config/
│   │   ├── employees.js
│   │   ├── vehicleTypes.js
│   │   ├── services.js
│   │   └── pricing.js
│   │
│   ├── utils/
│   │   ├── imageLoader.js
│   │
│   ├── App.jsx
│   ├── App.css
│   ├── main.jsx
│   └── index.css
├── index.html
├── package.json
└── vite.config.js
```

## Customization

You can easily customize:
- **Logo**: Place your logo image in the `public` folder as `logo.png`
- **Pricing**: Edit `src/config/pricing.js` to adjust prices for different vehicle types and services
- **Tax Rate**: Modify the `TAX_RATE` constant in `src/config/pricing.js`
- **Vehicle Types**: Add or modify vehicle types in `src/config/vehicleTypes.js`
- **Services**: Add or modify services in `src/config/services.js`

## Build for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

