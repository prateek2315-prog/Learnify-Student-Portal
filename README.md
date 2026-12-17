# Learnify Student Portal (Node.js + MongoDB)

## Folder structure
```
learnify/
├── server.js          ← Node.js server + REST API, connected to MongoDB
├── package.json       ← lists the "mongodb" driver package
└── public/
    ├── index.html     ← page structure
    ├── style.css      ← all styling
    └── script.js      ← front-end logic
```

## How to run
1. Make sure MongoDB is running: open MongoDB Compass and connect to `mongodb://localhost:27017`.
2. Open the `learnify` folder in VS Code and open the terminal (Ctrl + `).
3. First time only:  `npm install`
4. Start:  `node server.js`
5. Open http://localhost:3000

On the first run the server creates the database **learnify** with these collections:

| Collection     | What it holds                                            |
|----------------|----------------------------------------------------------|
| branches       | 6 branches (CSE, IT, ECE, EEE, ME, CE) with colours       |
| subjects       | 172 subjects with branch, semester and credits            |
| addon_courses  | 6 placement add-on courses                               |
| companies      | 16 companies with branches, skills and selection process |
| students       | one document per student (roll number = _id) with enrolled semesters, add-on courses and completed subjects |

Click **Refresh** in Compass to see new data after using the site.

To use MongoDB Atlas (cloud) instead, set the connection string before starting:
- PowerShell: `$env:MONGO_URI="mongodb+srv://user:pass@cluster.xxxxx.mongodb.net"; node server.js`
- Command Prompt: `set MONGO_URI=mongodb+srv://user:pass@cluster.xxxxx.mongodb.net && node server.js`

## API endpoints
| Method | Route                  | Purpose                                       |
|--------|------------------------|-----------------------------------------------|
| GET    | /api/health            | Check the server is running                   |
| GET    | /api/catalog           | Branches, subjects, add-on courses, companies |
| GET    | /api/progress/:roll    | Load a student's saved progress               |
| PUT    | /api/progress/:roll    | Save a student's progress (upsert)            |
