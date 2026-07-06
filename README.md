# TeamFlow

## Project Overview

TeamFlow is a web-based project management application developed to help teams organize their work more efficiently. It allows users to create projects, assign tasks to team members, track progress, communicate through comments, and manage project activities in one place.

The application is built using React.js for the frontend, Spring Boot for the backend, and MySQL as the database. The frontend and backend communicate through REST APIs, and user authentication is handled using JWT.

---

## Setup Instructions

### Software Required

- Java 17 or above
- springboot
- MySQL 8.0
- Maven
- Git
- VS Code or IntelliJ IDEA

---

### 1. Clone the project

```bash
git clone <repository-url>
cd TeamFlow
```

---

### 2. Create the database

Open MySQL Workbench and run:

```sql
CREATE DATABASE teamflow;
```

---

### 3. Configure the backend

Open the backend project and update the database details in the `application.properties` file.

Example:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/teamflow
spring.datasource.username=root
spring.datasource.password=your_password
```

---

### 4. Start the backend

```bash
mvn clean install
mvn spring-boot:run
```

The backend will run on:

```
http://localhost:8080
```

---

### 5. Start the frontend

Move to the frontend folder.

```bash
cd frontend
```

Install dependencies.

```bash
npm install
```

Run the application.

```bash
npm run dev
```

The frontend will be available at:

```
http://localhost:5173
```

---

## Environment Variables Required

### Backend (`application.properties`)

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/teamflow
spring.datasource.username=root
spring.datasource.password=your_password

spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true

jwt.secret=your_secret_key
jwt.expiration=86400000
```

### Frontend (`.env`)

```env
VITE_API_BASE_URL=http://localhost:8080/api
```

---

## Assumptions Made During Implementation

- Every user has to create an account before using the application.
- Only authenticated users can access project-related features.
- A task can be assigned to only one team member at a time.
- Project members can view and update only the projects they belong to.
- Notifications are generated only for important actions like task assignment and mentions.
- The application assumes that MySQL is already installed and running.
- Internet connection is required since the frontend communicates with the backend through REST APIs.

---

## Features Implemented

- User registration and login
- Secure authentication using JWT
- Create, edit and delete projects
- Add members to projects
- Create, assign and update tasks
- Task priority and status management
- Due date tracking
- Comment section for tasks
- User mention support in comments
- Notification system for important activities
- Root Cause Analysis (RCA) management
- Dashboard showing project and task information
- Responsive user interface
- REST API based communication between frontend and backend

---

## Known Limitations

- Email notifications are currently not available.
- Real-time updates are not implemented, so users may need to refresh the page to see recent changes.
- File upload support is limited.
- Calendar events are not synchronized with external calendar applications.
- The application has been tested mainly for small and medium-sized teams and may require additional optimization for larger organizations.
- Some advanced reporting features are left for future improvements.

---

