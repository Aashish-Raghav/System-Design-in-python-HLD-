const express = require("express");
const { MongoClient, ObjectId } = require("mongodb");

const PORT = 3000;
const MONGO_URI =
  process.env.MONGO_URI ||
  "mongodb://admin:password@localhost:27017/?authSource=admin";
const DB_NAME = "userdb";
const COLLECTION = "users";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req, _res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.url}`);
  next();
});

let db;
let usersCollection;

async function connectDB() {
  const client = new MongoClient(MONGO_URI);
  await client.connect();
  db = client.db(DB_NAME);
  usersCollection = db.collection(COLLECTION);
  console.log(`Connected to MongoDB (${DB_NAME}.${COLLECTION})`);
}

app.get("/", (_req, res) => {
  res.send(getPageHTML());
});

app.get("/api/users", async (_req, res) => {
  try {
    const users = await usersCollection
      .find({})
      .sort({ _id: -1 })
      .toArray();
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/users", async (req, res) => {
  try {
    const { name, email, jobDescription } = req.body;
    if (!name || !email || !jobDescription) {
      return res.status(400).json({ error: "All fields are required" });
    }
    const result = await usersCollection.insertOne({
      name,
      email,
      jobDescription,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const user = await usersCollection.findOne({ _id: result.insertedId });
    console.log("User created:", user.email);
    res.status(201).json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/users/:id", async (req, res) => {
  try {
    const { name, email, jobDescription } = req.body;
    if (!name || !email || !jobDescription) {
      return res.status(400).json({ error: "All fields are required" });
    }
    const id = new ObjectId(req.params.id);
    const result = await usersCollection.updateOne(
      { _id: id },
      {
        $set: {
          name,
          email,
          jobDescription,
          updatedAt: new Date(),
        },
      }
    );
    if (result.matchedCount === 0) {
      return res.status(404).json({ error: "User not found" });
    }
    const user = await usersCollection.findOne({ _id: id });
    console.log("User updated:", user.email);
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function getPageHTML() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>User Management</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #f4f6f8;
      color: #1a1a2e;
      line-height: 1.5;
      padding: 2rem;
    }
    .container { max-width: 720px; margin: 0 auto; }
    h1 { font-size: 1.75rem; margin-bottom: 0.25rem; }
    .subtitle { color: #64748b; margin-bottom: 2rem; }
    .card {
      background: #fff;
      border-radius: 10px;
      padding: 1.5rem;
      box-shadow: 0 1px 4px rgba(0,0,0,0.08);
      margin-bottom: 1.5rem;
    }
    label {
      display: block;
      font-size: 0.875rem;
      font-weight: 600;
      margin-bottom: 0.35rem;
      color: #334155;
    }
    input, textarea {
      width: 100%;
      padding: 0.6rem 0.75rem;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      font-size: 0.95rem;
      margin-bottom: 1rem;
      font-family: inherit;
    }
    input:focus, textarea:focus {
      outline: none;
      border-color: #3b82f6;
      box-shadow: 0 0 0 3px rgba(59,130,246,0.15);
    }
    textarea { resize: vertical; min-height: 80px; }
    .actions { display: flex; gap: 0.75rem; flex-wrap: wrap; }
    button {
      padding: 0.6rem 1.25rem;
      border: none;
      border-radius: 6px;
      font-size: 0.9rem;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.15s;
    }
    .btn-primary { background: #3b82f6; color: #fff; }
    .btn-primary:hover { background: #2563eb; }
    .btn-secondary { background: #e2e8f0; color: #334155; }
    .btn-secondary:hover { background: #cbd5e1; }
    .btn-edit { background: #f0fdf4; color: #166534; padding: 0.35rem 0.75rem; font-size: 0.8rem; }
    .btn-edit:hover { background: #dcfce7; }
    h2 { font-size: 1.1rem; margin-bottom: 1rem; }
    table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
    th, td { text-align: left; padding: 0.75rem; border-bottom: 1px solid #e2e8f0; }
    th { font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.04em; color: #64748b; }
    tr:hover td { background: #f8fafc; }
    .empty { text-align: center; color: #94a3b8; padding: 2rem; }
    .status { font-size: 0.85rem; margin-top: 0.75rem; min-height: 1.25rem; }
    .status.ok { color: #16a34a; }
    .status.err { color: #dc2626; }
    .mode-badge {
      display: inline-block;
      font-size: 0.75rem;
      background: #eff6ff;
      color: #1d4ed8;
      padding: 0.2rem 0.6rem;
      border-radius: 99px;
      margin-bottom: 1rem;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>User Management</h1>
    <p class="subtitle">Save and manage users in MongoDB</p>

    <div class="card">
      <span class="mode-badge" id="modeBadge">New user</span>
      <form id="userForm">
        <input type="hidden" id="userId" value="" />
        <label for="name">Name</label>
        <input type="text" id="name" placeholder="John Doe" required />

        <label for="email">Email ID</label>
        <input type="email" id="email" placeholder="john@example.com" required />

        <label for="jobDescription">Job Description</label>
        <textarea id="jobDescription" placeholder="Software Engineer" required></textarea>

        <div class="actions">
          <button type="submit" class="btn-primary" id="saveBtn">Save</button>
          <button type="button" class="btn-secondary" id="refreshBtn">Refresh</button>
          <button type="button" class="btn-secondary" id="clearBtn">Clear form</button>
        </div>
        <p class="status" id="status"></p>
      </form>
    </div>

    <div class="card">
      <h2>Saved Users</h2>
      <div id="usersTable">
        <p class="empty">Loading...</p>
      </div>
    </div>
  </div>

  <script>
    const form = document.getElementById("userForm");
    const userId = document.getElementById("userId");
    const nameInput = document.getElementById("name");
    const emailInput = document.getElementById("email");
    const jobInput = document.getElementById("jobDescription");
    const statusEl = document.getElementById("status");
    const modeBadge = document.getElementById("modeBadge");
    const usersTable = document.getElementById("usersTable");

    function setStatus(msg, isError) {
      statusEl.textContent = msg;
      statusEl.className = "status " + (isError ? "err" : "ok");
    }

    function clearForm() {
      userId.value = "";
      form.reset();
      modeBadge.textContent = "New user";
      setStatus("");
    }

    function fillForm(user) {
      userId.value = user._id;
      nameInput.value = user.name;
      emailInput.value = user.email;
      jobInput.value = user.jobDescription;
      modeBadge.textContent = "Editing user";
      setStatus("Loaded user for editing");
    }

    async function loadUsers() {
      try {
        const res = await fetch("/api/users");
        const users = await res.json();
        if (!res.ok) throw new Error(users.error || "Failed to load");

        if (users.length === 0) {
          usersTable.innerHTML = '<p class="empty">No users yet. Add one above.</p>';
          return;
        }

        usersTable.innerHTML = \`
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Job Description</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              \${users.map(u => \`
                <tr>
                  <td>\${escapeHtml(u.name)}</td>
                  <td>\${escapeHtml(u.email)}</td>
                  <td>\${escapeHtml(u.jobDescription)}</td>
                  <td><button class="btn-edit" data-id="\${u._id}">Edit</button></td>
                </tr>
              \`).join("")}
            </tbody>
          </table>
        \`;

        usersTable.querySelectorAll(".btn-edit").forEach(btn => {
          btn.addEventListener("click", () => {
            const user = users.find(u => u._id === btn.dataset.id);
            if (user) fillForm(user);
          });
        });
      } catch (err) {
        usersTable.innerHTML = '<p class="empty">Error loading users</p>';
        setStatus(err.message, true);
      }
    }

    function escapeHtml(str) {
      const div = document.createElement("div");
      div.textContent = str;
      return div.innerHTML;
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const payload = {
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        jobDescription: jobInput.value.trim(),
      };

      const isUpdate = !!userId.value;
      const url = isUpdate ? "/api/users/" + userId.value : "/api/users";
      const method = isUpdate ? "PUT" : "POST";

      try {
        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Save failed");

        setStatus(isUpdate ? "User updated successfully" : "User saved successfully");
        clearForm();
        await loadUsers();
      } catch (err) {
        setStatus(err.message, true);
      }
    });

    document.getElementById("refreshBtn").addEventListener("click", () => {
      loadUsers();
      setStatus("Refreshed from database");
    });

    document.getElementById("clearBtn").addEventListener("click", clearForm);

    loadUsers();
  </script>
</body>
</html>`;
}

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1);
  });
