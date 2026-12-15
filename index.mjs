import express from "express";
import mysql from "mysql2/promise";
import fetch from 'node-fetch';
import bcrypt from "bcrypt";
import 'dotenv/config';
import bcrypt from "bcryptjs";
import session from "express-session";


const app = express();

app.set("view engine", "ejs");
app.use(express.static("public"));


//for Express to get values using POST method
app.use(express.urlencoded({ extended: true }));

app.use(
    session({
        secret: process.env.SESSION_SECRET || "development-secret",
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            maxAge: 24 * 60 * 60 * 1000
        }
    })
);

//setting up database connection pool
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
    connectionLimit: 10,
    waitForConnections: true
});

//functions
async function getFoodData(query, pageNum) {
    const params = new URLSearchParams({
        api_key: process.env.GOV_API,
        query: query,
        dataType: "Branded",
        pageNumber: String(pageNum),
        pageSize: "25"
    });
    // let apiKey = process.env.GOV_API;

    let url = `https://api.nal.usda.gov/fdc/v1/foods/search?${params}`;

    const response = await fetch(url);
    return await response.json();
}

app.post("/search", (req, res) => {
    let searchTerm = req.body.query?.trim();

    if (!searchTerm) {
        return res.status(400).send("Please enter a food.");
    }

    res.redirect(`/results?query=${encodeURIComponent(searchTerm)}&page=1`);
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
app.post("/login", async (req, res) => {
    let username = req.body.username;
    let password = req.body.password;

    try {
        let [users] = await pool.query(
            "SELECT * FROM users WHERE username = ?",
            [username]
        );

        if (users.length === 0) {
            return res.send("Username or password is incorrect.");
        }

        let user = users[0];

        let correctPassword = await bcrypt.compare(
            password,
            user.passwordHash
        );

        if (!correctPassword) {
            return res.send("Username or password is incorrect.");
        }

        req.session.user = user;
        res.redirect("/");
    } catch (error) {
        console.log(error);
        res.send("Login failed.");
    }
});

// Register page
app.get("/register", (req, res) => {
    res.render("register");
});

// Register form
app.post("/register", async (req, res) => {
    const { username, password, confirmPassword, allergies } = req.body;

    if (password !== confirmPassword) {
        return res.send("Passwords do not match.");
    }

    /********************************************************
     *  console.log("Register attempt:", username);
        console.log("Allergies:", allergies);
    
        const selectedAllergies = Array.isArray(allergies)
            ? allergies
            : allergies
                ? [allergies]
                : [];
    
        const allergiesText = selectedAllergies.join(", ");
    
        try {
            const result = await registerUser(username, password, allergiesText);
            return res.send(`Account created for ${username}`);
        } catch (err) {
            console.error("Registration error:", err);
            return res.status(500).send("Registration error");
        }
     */

    if (!Array.isArray(allergies)) {
        allergies = allergies ? [allergies] : [];
    }

    try {
        let [users] = await pool.query(
            "SELECT * FROM users WHERE username = ?",
            [username]
        );

        if (users.length > 0) {
            return res.send("Username already exists.");
        }

        let passwordHash = await bcrypt.hash(password, 10);

        await pool.query(
            "INSERT INTO users (username, passwordHash, allergies) VALUES (?, ?, ?)",
            [username, passwordHash, allergies.join(", ")]
        );

        res.redirect("/login");
    } catch (error) {
        console.log(error);
        res.send("Registration failed.");
    }
});

// Logout
app.post("/logout", (req, res) => {
    req.session.destroy();
    res.redirect("/login");
});

//incoming pages
app.get('/search', (req, res) => {
    res.render('search');
});

app.get('/results', async (req, res) => {
    let searchTerm = req.query.query?.trim();
    let pageNum = req.query.page || 1;
    if (!searchTerm) {
        return res.status(400).send("Please enter a food.");
    }
    const data = await getFoodData(searchTerm, pageNum);

    if (!data || !data.foods || data.foods.length === 0) {
        return res.status(404).send("No results found.");
    }



    res.render('results', {
        foods: data.foods,
        searchTerm,
        currentPage: data.currentPage,
        totalPages: data.totalPages,
        totalHits: data.totalHits
    });
});
// Temporary pages

app.get("/meal-plans", (req, res) => {
    res.send("Meal plans page coming soon");
});

app.get("/shopping-list", (req, res) => {
    res.send("Shopping list page coming soon");
});

app.get("/profile", (req, res) => {
    res.send("Profile page coming soon");
});

// Admin routes
app.get("/admin", async function (req, res) {
    const users = await getUsers();
    res.render("useradmin", { users });
});

app.get("/user/delete", async function (req, res) {
    let userId = req.query.user_id;
    if (!userId) {
        return res.status(400).send("User ID is required");
    }
    let sql = `DELETE
               FROM users 
               WHERE user_id = ?`;
    let params = [userId];
    const [result] = await pool.query(sql, params);
    res.redirect("/admin");
})

// Registration Functions
async function registerUser(username, password, allergies) {
    const passwordHash = await bcrypt.hash(password, 12);

    let sql = `INSERT INTO users (username, password_hash, allergies)
               VALUES (?, ?, ?)`;
    let params = [username, passwordHash, allergies];
    const [result] = await pool.query(sql, params);
    return result;
}

// User Functions
async function getUsers() {
    let sql = `SELECT *
               FROM users`;
    const [rows] = await pool.query(sql);
    return rows;
}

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
