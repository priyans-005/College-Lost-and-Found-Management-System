# College Lost and Found Management System

## Project Overview

The College Lost and Found Management System is a web-based application designed to help students and college staff report, search, and recover lost or found items within the college campus.

It provides a centralised platform for managing item reports, identifying possible matches, and handling item recovery requests.

## Objectives

- Provide an easy way to report lost and found items.
- Allow users to browse, search, filter, and sort reported items.
- Help users identify possible matches between lost and found items.
- Allow users to submit claims for found items.
- Enable administrators to review and manage recovery requests.
- Maintain item and claim information in a centralised database.

## Features

- Student registration and login.
- Role-based student and administrator access.
- Report Lost Items.
- Report Found Items.
- Add item photographs.
- Browse Lost and Found Items.
- Search, filter, and sort items.
- Rule-based item matching.
- Submit item recovery claims.
- View personal claim history.
- Track claim status: Pending, Approved, or Rejected.
- Admin dashboard with claim statistics.
- Admin can approve or reject claims.
- Automatically mark found items as Claimed after approval.
- Prevent deletion of claimed found items.
- Restrict item deletion to the item owner or administrator.
- Secure authentication using JWT.

## Technologies Used

### Frontend
- HTML5
- CSS3
- JavaScript

### Backend
- Node.js
- Express.js

### Database
- MySQL
- MySQL2

### Authentication and Security
- JSON Web Token (JWT)
- bcryptjs
- Role-based access control
- dotenv for environment configuration
- CORS for cross-origin requests

## Project Structure

```text
LostAndFound/
│
├── ai-service/
├── backend/
│   ├── server.js
│   ├── package.json
│   └── .env
│
├── database/
├── frontend/
│   ├── index.html
│   ├── login.html
│   ├── register.html
│   ├── report-lost.html
│   ├── report-found.html
│   ├── browse-items.html
│   ├── my-claims.html
│   ├── admin.html
│   ├── auth.js
│   ├── login.js
│   ├── register.js
│   ├── style.css
│   └── script.js
│
├── uploads/
├── .gitignore
└── README.md
```

## How to Run the Project

### Prerequisites

- Node.js and npm
- MySQL Server
- A modern web browser
- Visual Studio Code (recommended)

### Backend Setup

1. Open Command Prompt.
2. Navigate to the backend folder:

```bash
cd /d "%USERPROFILE%\Documents\LostAndFound\backend"
```

3. Install the required dependencies:

```bash
npm install
```

4. Configure the database credentials and JWT secret in the `.env` file.
5. Start the backend server:

```bash
node server.js
```

The backend runs at:

`http://localhost:5000`

### Frontend Setup

1. Open the frontend folder.
2. Open `index.html` in a web browser.
3. Register or log in to access the application.
4. Use the available features according to your account role.

**Note:** Ensure that the MySQL server is running, the `lost_and_found` database and required tables are configured, and the backend server is active before using the application.

Never share or upload your `.env` file containing database credentials or JWT secrets.

## Item Matching

The application currently uses a rule-based matching approach to compare lost and found item information.

The matching process considers:

- Item name
- Category
- Location
- Date
- Description

A matching score is calculated to identify and display possible matches between lost and found items.

## Claim Management

1. A student identifies a potentially matching found item.
2. The student submits a claim with an identification description.
3. The administrator reviews the claim through the Admin Dashboard.
4. The administrator approves or rejects the request.
5. When approved, the corresponding found item is automatically marked as Claimed.
6. Students can track their claim status through the My Claims page.

## Future Enhancements

- AI/ML-based item matching.
- Email notifications for claim updates.
- Enhanced image-based item recognition.
- Advanced reporting and analytics.

## Project Purpose

Developed as an academic project to improve the process of reporting, identifying, and recovering lost belongings within a college campus.