/* =========================================================
   Learnify Student Portal — server.js
   Node.js server connected to MongoDB.
   - Serves the website from the /public folder
   - REST API for course data and student progress
   - Stores everything in MongoDB (database "learnify")

   Setup: npm install        (installs the MongoDB driver, once)
   Run:   node server.js     then open  http://localhost:3000
   ========================================================= */

const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, "public");

/* ---------------- Starting data (copied into MongoDB on first run) ---------------- */

const ALL = ["CSE", "IT", "ECE", "EEE", "ME", "CE"];

const BRANCHES = {
  CSE: { n: "Computer Science", c: "#2453ff" },
  IT: { n: "Information Technology", c: "#8a3ffc" },
  ECE: { n: "Electronics & Communication", c: "#ff5a5f" },
  EEE: { n: "Electrical & Electronics", c: "#e0a400" },
  ME: { n: "Mechanical", c: "#16a34a" },
  CE: { n: "Civil", c: "#0891b2" },
};

// Semesters 1 and 2 are common to every branch
const COMMON = [
  ["Engineering Mathematics I", "Engineering Physics", "Basic Electrical Engineering", "Programming in C", "Engineering Graphics"],
  ["Engineering Mathematics II", "Engineering Chemistry", "Basic Electronics", "Engineering Mechanics", "Communication Skills"],
];

// Semesters 3 to 8 for each branch
const SUBJECTS = {
  CSE: [
    ["Data Structures", "Discrete Mathematics", "Digital Logic Design", "OOP with Java", "Computer Organization"],
    ["Design & Analysis of Algorithms", "Operating Systems", "Database Management Systems", "Theory of Computation", "Probability & Statistics"],
    ["Computer Networks", "Software Engineering", "Compiler Design", "Web Technologies", "Microprocessors"],
    ["Machine Learning", "Cloud Computing", "Information Security", "Distributed Systems", "Mobile App Development"],
    ["Artificial Intelligence", "Big Data Analytics", "Deep Learning", "Cryptography", "Project Phase I"],
    ["Blockchain Technology", "DevOps", "Internet of Things", "Project Phase II"],
  ],
  IT: [
    ["Data Structures", "Discrete Mathematics", "Digital Electronics", "OOP with Java", "Computer Architecture"],
    ["Design & Analysis of Algorithms", "Operating Systems", "Database Management Systems", "Python Programming", "Probability & Statistics"],
    ["Computer Networks", "Web Development", "Software Engineering", "Data Mining", "Advanced Java"],
    ["Cloud Computing", "Machine Learning", "Cyber Security", "UI UX Design", "Mobile Computing"],
    ["Artificial Intelligence", "Big Data Analytics", "Network Security", "DevOps", "Project Phase I"],
    ["Internet of Things", "Blockchain Technology", "Project Phase II"],
  ],
  ECE: [
    ["Network Analysis", "Electronic Devices & Circuits", "Signals & Systems", "Digital Electronics", "Engineering Mathematics III"],
    ["Analog Circuits", "Electromagnetic Theory", "Control Systems", "Microprocessors & Microcontrollers", "Analog Communication"],
    ["Digital Communication", "Linear Integrated Circuits", "Digital Signal Processing", "Antenna & Wave Propagation", "Embedded Systems"],
    ["VLSI Design", "Microwave Engineering", "Computer Networks", "Internet of Things", "Optical Communication"],
    ["Wireless Communication", "Radar Engineering", "Digital Image Processing", "Project Phase I"],
    ["Satellite Communication", "Robotics", "Project Phase II"],
  ],
  EEE: [
    ["Circuit Theory", "Electrical Machines I", "Electronic Devices", "Electromagnetic Fields", "Engineering Mathematics III"],
    ["Electrical Machines II", "Power Systems I", "Control Systems", "Measurements & Instrumentation", "Digital Electronics"],
    ["Power Systems II", "Power Electronics", "Microprocessors", "Signals & Systems", "Electrical Drives"],
    ["Switchgear & Protection", "Renewable Energy Systems", "Embedded Systems", "High Voltage Engineering"],
    ["Smart Grid", "Electric Vehicles", "Power System Operation & Control", "Project Phase I"],
    ["FACTS Devices", "Energy Audit & Management", "Project Phase II"],
  ],
  ME: [
    ["Engineering Thermodynamics", "Strength of Materials", "Manufacturing Processes", "Material Science", "Engineering Mathematics III"],
    ["Fluid Mechanics", "Kinematics of Machinery", "Applied Thermodynamics", "Machine Drawing", "Metrology"],
    ["Heat Transfer", "Dynamics of Machinery", "Design of Machine Elements", "IC Engines", "Manufacturing Technology"],
    ["CAD CAM", "Refrigeration & Air Conditioning", "Finite Element Analysis", "Industrial Engineering"],
    ["Automobile Engineering", "Mechatronics", "Robotics", "Project Phase I"],
    ["Additive Manufacturing", "Power Plant Engineering", "Project Phase II"],
  ],
  CE: [
    ["Surveying", "Mechanics of Solids", "Fluid Mechanics", "Building Materials", "Engineering Mathematics III"],
    ["Structural Analysis I", "Geotechnical Engineering I", "Hydraulics", "Concrete Technology", "Transportation Engineering"],
    ["Design of RCC Structures", "Structural Analysis II", "Environmental Engineering", "Geotechnical Engineering II", "Estimation & Costing"],
    ["Design of Steel Structures", "Water Resources Engineering", "Highway Engineering", "Construction Management"],
    ["Prestressed Concrete", "Bridge Engineering", "Remote Sensing & GIS", "Project Phase I"],
    ["Earthquake Engineering", "Green Buildings", "Project Phase II"],
  ],
};

const ADDONS = [
  { n: "DSA Bootcamp", d: "Arrays to graphs and dynamic programming, with 150 practice problems", w: "8 weeks", c: "#2453ff" },
  { n: "Aptitude & Reasoning", d: "Quant, logical and verbal sections of campus tests", w: "4 weeks", c: "#e0a400" },
  { n: "SQL & Databases", d: "Joins, indexing and interview queries", w: "3 weeks", c: "#8a3ffc" },
  { n: "System Design Basics", d: "Scalability, caching, load balancing, design rounds", w: "5 weeks", c: "#ff5a5f" },
  { n: "Cloud Foundations", d: "AWS, Azure and Oracle Cloud basics", w: "4 weeks", c: "#0891b2" },
  { n: "Communication & HR Prep", d: "Group discussions, resumes and mock HR interviews", w: "3 weeks", c: "#16a34a" },
];

const COMPANIES = [
  { n: "Amazon", t: "Product", c: "#ff9900", b: ["CSE", "IT", "ECE", "EEE"], s: ["DSA", "Java", "C++", "System Design", "OOP", "Problem Solving"], r: "Online assessment → 3–4 technical interviews → bar raiser round" },
  { n: "Microsoft", t: "Product", c: "#00a4ef", b: ["CSE", "IT", "ECE"], s: ["DSA", "C++", "Operating Systems", "DBMS/SQL", "System Design", "Problem Solving"], r: "Coding test → 3 technical interviews → AA (as-appropriate) round" },
  { n: "Google", t: "Product", c: "#4285f4", b: ["CSE", "IT", "ECE"], s: ["DSA", "Problem Solving", "System Design", "Python", "C++", "Computer Networks"], r: "Online challenge → 3–4 coding interviews → Googleyness round" },
  { n: "Oracle", t: "Product", c: "#c74634", b: ["CSE", "IT", "ECE", "EEE"], s: ["DBMS/SQL", "Java", "OOP", "Operating Systems", "Cloud", "DSA"], r: "Aptitude + coding test → 2 technical interviews → HR" },
  { n: "Adobe", t: "Product", c: "#fa0f00", b: ["CSE", "IT", "ECE"], s: ["DSA", "C++", "OOP", "Operating Systems", "Aptitude"], r: "Coding + aptitude test → 3 technical interviews → director round" },
  { n: "Goldman Sachs", t: "Product", c: "#6f9ed4", b: ["CSE", "IT", "ECE", "EEE", "ME"], s: ["DSA", "Probability & Maths", "Java", "Aptitude", "Problem Solving"], r: "HackerRank test → 3–4 technical interviews → HR" },
  { n: "IBM", t: "Product", c: "#0f62fe", b: ["CSE", "IT", "ECE", "EEE"], s: ["Cloud", "Python", "DBMS/SQL", "Linux", "Aptitude"], r: "Cognitive games + coding test → technical interview → HR" },
  { n: "Qualcomm", t: "Core", c: "#3253dc", b: ["ECE", "EEE", "CSE"], s: ["Digital Electronics", "C", "Embedded Systems", "Computer Architecture", "Signal Processing", "VLSI"], r: "Technical MCQ test → 2–3 technical interviews → HR" },
  { n: "Texas Instruments", t: "Core", c: "#cc0000", b: ["ECE", "EEE"], s: ["Analog Circuits", "Digital Electronics", "Control Systems", "Embedded Systems", "Aptitude"], r: "Hardware or software test → 2 technical interviews → HR" },
  { n: "L&T", t: "Core", c: "#f2a900", b: ["ME", "CE", "EEE"], s: ["AutoCAD", "Structural Design", "Project Management", "Site Engineering", "Aptitude"], r: "Aptitude + technical test → technical interview → HR" },
  { n: "Tata Motors", t: "Core", c: "#1c4a9c", b: ["ME", "EEE"], s: ["Automobile Engineering", "CAD", "Thermodynamics", "Manufacturing", "EV Basics"], r: "Online test → group discussion → technical + HR interview" },
  { n: "TCS", t: "Service", c: "#0f6cbd", b: ALL, s: ["Aptitude", "Programming Basics", "DBMS/SQL", "Communication", "Problem Solving"], r: "TCS NQT (aptitude + coding) → technical + managerial + HR" },
  { n: "Infosys", t: "Service", c: "#007cc3", b: ALL, s: ["Aptitude", "Python", "Java", "DBMS/SQL", "Communication"], r: "Online test → technical interview → HR" },
  { n: "Wipro", t: "Service", c: "#7c3aed", b: ALL, s: ["Aptitude", "Programming Basics", "Communication", "Essay Writing"], r: "Online assessment + essay → technical interview → HR" },
  { n: "Accenture", t: "Service", c: "#a100ff", b: ALL, s: ["Aptitude", "Programming Basics", "Cloud", "Communication"], r: "Cognitive + technical test → coding round → communication test → interview" },
  { n: "Deloitte", t: "Consulting", c: "#26890d", b: ALL, s: ["Aptitude", "DBMS/SQL", "Data Analysis", "Communication", "Business Awareness"], r: "Aptitude test → group discussion → technical + HR interview" },
];

/* ---------------- MongoDB connection ---------------- */

const { MongoClient } = require("mongodb");

// Same address that MongoDB Compass uses by default
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017";
const DB_NAME = "learnify";

const client = new MongoClient(MONGO_URI, { serverSelectionTimeoutMS: 5000 });
let db; // set once connected

// Fill the catalog collections the first time the server runs
async function seedDatabase() {
  const branches = db.collection("branches");
  if ((await branches.countDocuments()) > 0) return; // already seeded

  console.log("First run: adding branches, subjects, add-on courses and companies to MongoDB...");

  await branches.insertMany(
    ALL.map((code, i) => ({ _id: code, name: BRANCHES[code].n, color: BRANCHES[code].c, order: i }))
  );

  const subjectDocs = [];
  const credits = (name, i) => (/Project/.test(name) ? 6 : i < 3 ? 4 : 3);
  COMMON.forEach((list, s) =>
    list.forEach((name, i) => subjectDocs.push({ branch: "ALL", semester: s + 1, name, credits: credits(name, i), order: i }))
  );
  for (const code of ALL) {
    SUBJECTS[code].forEach((list, s) =>
      list.forEach((name, i) => subjectDocs.push({ branch: code, semester: s + 3, name, credits: credits(name, i), order: i }))
    );
  }
  await db.collection("subjects").insertMany(subjectDocs);

  await db.collection("addon_courses").insertMany(
    ADDONS.map((a, i) => ({ name: a.n, description: a.d, duration: a.w, color: a.c, order: i }))
  );

  await db.collection("companies").insertMany(
    COMPANIES.map((c, i) => ({ name: c.n, type: c.t, color: c.c, branches: c.b, skills: c.s, process: c.r, order: i }))
  );

  console.log(`Seeded ${ALL.length} branches, ${subjectDocs.length} subjects, ${ADDONS.length} add-on courses, ${COMPANIES.length} companies.`);
}

async function connectDB() {
  await client.connect();
  db = client.db(DB_NAME);
  // students: one document per student, roll number is the _id (so it is unique)
  // Index to speed up subject lookups by branch and semester
  await db.collection("subjects").createIndex({ branch: 1, semester: 1, order: 1 });
  await seedDatabase();
  console.log(`Connected to MongoDB → ${MONGO_URI}/${DB_NAME}`);
}

// Build the catalog object that script.js expects, from MongoDB
async function getCatalog() {
  const sortByOrder = { sort: { order: 1 } };
  const branchDocs = await db.collection("branches").find({}, sortByOrder).toArray();
  const subjectDocs = await db.collection("subjects").find({}, { sort: { branch: 1, semester: 1, order: 1 } }).toArray();
  const addonDocs = await db.collection("addon_courses").find({}, sortByOrder).toArray();
  const companyDocs = await db.collection("companies").find({}, sortByOrder).toArray();

  const branches = {};
  branchDocs.forEach((b) => (branches[b._id] = { n: b.name, c: b.color }));

  const common = [[], []];
  const subjects = {};
  branchDocs.forEach((b) => (subjects[b._id] = [[], [], [], [], [], []]));
  for (const s of subjectDocs) {
    if (s.branch === "ALL") common[s.semester - 1].push(s.name);
    else if (subjects[s.branch]) subjects[s.branch][s.semester - 3].push(s.name);
  }

  const allCodes = branchDocs.map((b) => b._id);
  return {
    branches,
    common,
    subjects,
    addons: addonDocs.map((a) => ({ n: a.name, d: a.description, w: a.duration, c: a.color })),
    companies: companyDocs.map((c) => ({
      n: c.name, t: c.type, c: c.color, s: c.skills, r: c.process,
      b: c.branches.length === allCodes.length ? allCodes : c.branches,
    })),
  };
}

/* ---------------- Helpers ---------------- */

function sendJSON(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 100000) {
        reject(new Error("Body too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
  });
}

// Roll numbers: 3–20 letters/digits, e.g. 01FE25BEC029
const validRoll = (roll) => /^[A-Za-z0-9]{3,20}$/.test(roll);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

function serveStatic(req, res, pathname) {
  const file = pathname === "/" ? "/index.html" : pathname;
  const fullPath = path.normalize(path.join(PUBLIC_DIR, decodeURIComponent(file)));

  // Block "../" tricks that try to leave the public folder
  if (!fullPath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  fs.readFile(fullPath, (err, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      return res.end("404 – Not found");
    }
    res.writeHead(200, { "Content-Type": MIME[path.extname(fullPath)] || "application/octet-stream" });
    res.end(data);
  });
}

/* ---------------- API routes ---------------- */

async function handleAPI(req, res, pathname) {
  // GET /api/health  → quick check that the server is running
  if (req.method === "GET" && pathname === "/api/health") {
    return sendJSON(res, 200, { status: "ok", time: new Date().toISOString() });
  }

  // GET /api/catalog → branches, subjects, add-ons and companies
  if (req.method === "GET" && pathname === "/api/catalog") {
    return sendJSON(res, 200, await getCatalog());
  }

  // /api/progress/:roll  → load (GET) or save (PUT) one student's progress
  const match = pathname.match(/^\/api\/progress\/([^/]+)$/);
  if (match) {
    const roll = decodeURIComponent(match[1]).toUpperCase();
    if (!validRoll(roll)) return sendJSON(res, 400, { error: "Invalid roll number" });

    const students = db.collection("students");

    if (req.method === "GET") {
      const doc = await students.findOne({ _id: roll });
      if (!doc) return sendJSON(res, 404, { error: "No saved progress" });
      // Convert the MongoDB document into the shape script.js uses
      const done = {};
      (doc.completedSubjects || []).forEach((k) => (done[k] = 1));
      return sendJSON(res, 200, {
        user: { name: doc.name, roll: doc._id, branch: doc.branch, sem: String(doc.currentSemester) },
        sems: doc.enrolledSemesters || [],
        add: doc.addonCourses || [],
        done,
        updatedAt: doc.updatedAt,
      });
    }

    if (req.method === "PUT") {
      let body;
      try {
        body = await readBody(req);
      } catch (e) {
        return sendJSON(res, 400, { error: e.message });
      }
      const user = body.user || {};
      if (!ALL.includes(user.branch)) return sendJSON(res, 400, { error: "Unknown branch" });

      // Only keep valid semesters (1–8) with no duplicates
      const sems = [...new Set((body.sems || []).map(Number))]
        .filter((n) => Number.isInteger(n) && n >= 1 && n <= 8)
        .sort((a, b) => a - b);
      const addonNames = (await db.collection("addon_courses").find().toArray()).map((a) => a.name);
      const add = [...new Set(body.add || [])].filter((n) => addonNames.includes(n));
      const completed = Object.keys(body.done || {}).filter((k) => typeof k === "string" && k.length < 120);

      // Insert the student if new, otherwise update (upsert)
      await students.updateOne(
        { _id: roll },
        {
          $set: {
            name: String(user.name || "").slice(0, 60),
            branch: user.branch,
            currentSemester: Number(user.sem) || 1,
            enrolledSemesters: sems,
            addonCourses: add,
            completedSubjects: completed,
            updatedAt: new Date(),
          },
          $setOnInsert: { createdAt: new Date() },
        },
        { upsert: true }
      );
      return sendJSON(res, 200, { saved: true });
    }
  }

  return sendJSON(res, 404, { error: "Unknown API route" });
}

/* ---------------- Start server ---------------- */

const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  console.log(`${req.method} ${pathname}`);

  if (pathname.startsWith("/api/")) {
    handleAPI(req, res, pathname).catch((err) => {
      console.error(err);
      sendJSON(res, 500, { error: "Server error" });
    });
  } else {
    serveStatic(req, res, pathname);
  }
});

connectDB()
  .then(() => {
    server.listen(PORT, () => console.log(`Learnify is running →  http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error("\n❌ Could not connect to MongoDB at " + MONGO_URI);
    console.error("   Make sure the MongoDB server is running (open Compass and check you can connect to this address).");
    console.error("   Details: " + err.message + "\n");
    process.exit(1);
  });
