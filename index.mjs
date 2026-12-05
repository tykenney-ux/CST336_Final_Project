import express from "express";
import mysql from "mysql2/promise";

const app = express();

app.set("view engine", "ejs");
app.use(express.static("public"));
app.use(express.urlencoded({ extended: true }));

//for Express to get values using POST method
app.use(express.urlencoded({ extended: true }));

//setting up database connection pool
const pool = mysql.createPool({
  host: "your_hostname",
  user: "your_username",
  password: "your_password",
  database: "your_database",
  connectionLimit: 10,
  waitForConnections: true,
});

// Home page
app.get("/", (req, res) => {
  res.render("index");
});

// Login page
app.get("/login", (req, res) => {
  res.render("login");
});

// Login form
app.post("/login", (req, res) => {
  const { username, password } = req.body;

  console.log("Login attempt:", username);

  // Database login logic will go here later
  res.send(`Login submitted for ${username}`);
});

// Register page
app.get("/register", (req, res) => {
  res.render("register");
});

// Register form
app.post("/register", (req, res) => {
  const { username, password, confirmPassword, allergies } = req.body;

  if (password !== confirmPassword) {
    return res.send("Passwords do not match");
  }

  console.log("Register attempt:", username);
  console.log("Allergies:", allergies);

  // Database registration logic will go here later
  res.send(`Account created for ${username}`);
});

// Temporary pages
app.get("/search", (req, res) => {
  res.send("Search page coming soon");
});

app.get("/meal-plans", (req, res) => {
  res.send("Meal plans page coming soon");
});

app.get("/shopping-list", (req, res) => {
  res.send("Shopping list page coming soon");
});

app.get("/profile", (req, res) => {
  res.send("Profile page coming soon");
});

// DB Test
app.get("/dbTest", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT CURDATE()");
    res.send(rows);
  } catch (err) {
    console.error("Database error:", err);
    res.status(500).send("Database error");
  }
});

app.listen(3000, () => {
  console.log("Express server running");
});
