# Employee Profile Pictures

## How to Add Profile Pictures

1. Place employee profile picture files in this `public/employees` folder
2. Name the files as follows (you can use any supported format):
   - `emp1.webp`, `emp1.jpg`, `emp1.png`, or `emp1.jpeg` for Employee 1
   - `emp2.webp`, `emp2.jpg`, `emp2.png`, or `emp2.jpeg` for Employee 2
   - `emp3.webp`, `emp3.jpg`, `emp3.png`, or `emp3.jpeg` for Employee 3
   - `emp4.webp`, `emp4.jpg`, `emp4.png`, or `emp4.jpeg` for Employee 4
   - `emp5.webp`, `emp5.jpg`, `emp5.png`, or `emp5.jpeg` for Employee 5

3. **Supported formats**: WEBP, JPG, JPEG, PNG
   - The system will automatically try formats in this order: webp → jpg → jpeg → png
   - You only need to provide ONE format per employee (the system will find it)
   - If multiple formats exist, it will use the first one found (prefers webp)

4. Recommended size: 200x200 pixels or larger (will be automatically resized)

## Current Profile Picture Paths

The application will automatically try these paths for each employee:
- `/employees/emp1.webp` (tries first)
- `/employees/emp1.jpg`
- `/employees/emp1.jpeg`
- `/employees/emp1.png`

Same pattern for emp2, emp3, emp4, and emp5.

## Profile Picture Display Locations

Profile pictures will appear in:
1. Employee Management - Today's Pay page
2. Employee Management - Earning History page
3. Billing Form - Employee selection
4. Service History - Invoice cards

**Note:** Profile pictures will NOT appear in invoices (only names will be shown).

