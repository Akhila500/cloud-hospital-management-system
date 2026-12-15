# MediCloud - Hospital Management System (No MongoDB)

A local educational demo built with Node.js, Express, EJS and in-memory JavaScript arrays. No MongoDB or database setup is required.

## Run in VS Code
1. Extract this ZIP and open the project folder.
2. Open Terminal in VS Code.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open http://localhost:3000.
6. Create an admin account from the registration page.

## Features
- Admin registration and login
- Dashboard summary
- Add, view, edit and delete patients
- Add, view, edit and delete doctors
- Schedule appointments and update appointment status
- Responsive user interface

## Important limitations
This version stores data in server memory only. All accounts and records disappear when the server stops or restarts. Passwords are plain text in this demonstration. It is only for learning and local demonstration, not real patient data or production use. It is not truly cloud-persistent. To deploy a persistent cloud application, connect a database and implement production-grade security.
