import express from "express";
import mysql from "mysql2/promise";
import fetch from 'node-fetch';
import bcrypt from "bcrypt";
import 'dotenv/config';
// import bcrypt from "bcryptjs";
import session from "express-session";


const app = express();

app.set("view engine", "ejs");
app.use(express.static("public"));


//for Express to get values using POST method
app.use(express.urlencoded({ extended: true }));
app.set('trust proxy', 1); // trust first proxy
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

app.use((req, res, next) => {
    res.locals.currentUser = req.session.user || null;
    next();
})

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
app.get("/", async (req, res) => {
    const params = new URLSearchParams({
        client_id: process.env.UNSLASH_API_KEY,
        query: "food",
        orientation: "landscape",
        content_filter: "low",
        featured: true
    });
    let url = `https://api.unsplash.com/photos/random?${params}`;
    let response = await fetch(url);
    let data = await response.json();
    const randomImage = data.urls.full;
    // const randomImage = await getRandomPicture();
    res.render("index", { message: req.query.message, randomImage });
});

// Login page
app.get("/login", (req, res) => {
    res.render("login", { message: req.query.message });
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
            const message = encodeURIComponent("Username or password is incorrect.");
            return res.redirect(`/login?message=${message}`);
            // return res.send("Username or password is incorrect.");
        }

        let user = users[0];

        let correctPassword = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!correctPassword) {
            const message = encodeURIComponent("Username or password is incorrect.");
            return res.redirect(`/login?message=${message}`);
            // return res.send("Username or password is incorrect.");
        }

        req.session.user = user;
        req.session.userId = user.user_id;
        req.session.authenticated = true;
        const message = encodeURIComponent("Successfull log in.");
        res.redirect(`/?message=${message}`);
        // res.redirect("/");
    } catch (error) {
        console.log(error);

        const message = encodeURIComponent("Login failed.");
        res.redirect(`/login?message=${message}`);
    }
});

// Register page
app.get("/register", async (req, res) => {
    let sql = `SELECT *
               FROM allergens`;
    const [allergens] = await pool.query(sql);
    res.render("register", { message: req.query.message, allergens });
});

// Register form
app.post("/register", async (req, res) => {
    const { username, password, confirmPassword, allergies } = req.body;

    //validating password
    if (password !== confirmPassword) {
        const message = encodeURIComponent("Passwords do not match.");
        res.redirect(`/register?message=${message}`);
    }
    //validating unique username
    let [users] = await pool.query(
        "SELECT * FROM users WHERE username = ?",
        [username]
    );

    if (users.length > 0) {
        const message = encodeURIComponent("Username already exists.");
        res.redirect(`/register?message=${message}`);
    }

    console.log("Register attempt:", username);
    console.log("Allergies:", allergies);

    const selectedAllergies = Array.isArray(allergies)
        ? allergies
        : allergies
            ? [allergies]
            : [];

    const allergiesText = selectedAllergies.join(", ");

    try {
        const result = await registerUser(username, password, allergiesText);
        const message = encodeURIComponent("Account successfully created.");
        res.redirect(`/login?message=${message}`);
        // return res.send(`Account created for ${username}`);
    } catch (err) {
        console.error("Registration error:", err);
        return res.status(500).send("Registration error");
    }
});

// Logout
app.post("/logout", isAuthenticated, (req, res) => {
    req.session.destroy();
    const message = encodeURIComponent("Successfully Logged out.");
    res.redirect(`/login?message=${message}`);
});

//incoming pages
app.get('/search', (req, res) => {
    res.render('search', { message: req.query.message });
});

app.get('/results', async (req, res) => {
    const searchTerm = req.query.query?.trim();
    const userId = req.session.user?.user_id;

    let pageNum = req.query.page || 1;
    if (!searchTerm) {
        const message = encodeURIComponent("Please enter a food.");
        return res.redirect(`/search?message=${message}`);
        // return res.status(400).send("Please enter a food.");
    }
    const data = await getFoodData(searchTerm, pageNum);

    let sql = `SELECT *
               FROM allergens`;
    const [allergens] = await pool.query(sql);

    if (!data || !data.foods || data.foods.length === 0) {
        // return res.status(404).send("No results found.");
        const message = encodeURIComponent("No results found.");
        return res.redirect(`/search?message=${message}`);
    }

    let history_sql = `INSERT INTO search_history (user_id, search_name)
               VALUES (?, ?)`;
    let params = [userId, searchTerm];
    const [result] = await pool.query(history_sql, params);

    res.render('results', {
        foods: data.foods,
        searchTerm,
        currentPage: data.currentPage,
        totalPages: data.totalPages,
        totalHits: data.totalHits,
        allergens
    });
});
// Temporary pages
app.get('/api/results/mealPlans', async (req, res) => {
    const userId = req.session.user?.user_id;

    if (!userId) {
        return res.status(401).json({
            error: "You must be logged in."
        });
    }

    try {
        const [rows] = await pool.query(
            `SELECT
                mp.meal_plan_id,
                mp.name AS meal_plan_name,
                mpi.meal_plan_item_id,
                fi.food_item_id,
                fi.name AS item_name
             FROM meal_plans AS mp
             LEFT JOIN meal_plan_items AS mpi
                ON mpi.meal_plan_id = mp.meal_plan_id
             LEFT JOIN food_items AS fi
                ON fi.food_item_id = mpi.food_item_id
             WHERE mp.user_id = ?
             ORDER BY mp.name, fi.name`,
            [userId]
        );

        const mealPlans = {};

        for (const row of rows) {
            if (!mealPlans[row.meal_plan_id]) {
                mealPlans[row.meal_plan_id] = {
                    meal_plan_id: row.meal_plan_id,
                    name: row.meal_plan_name,
                    items: []
                };
            }

            if (row.meal_plan_item_id) {
                mealPlans[row.meal_plan_id].items.push({
                    meal_plan_item_id: row.meal_plan_item_id,
                    food_item_id: row.food_item_id,
                    name: row.item_name
                });
            }
        }

        res.json({
            mealPlans: Object.values(mealPlans)
        });
    } catch (error) {
        console.error("Meal plan API error:", error);
        res.status(500).json({
            error: "Unable to retrieve meal plans."
        });
    }

});
app.get("/meal-plans", isAuthenticated, (req, res) => {
    res.render("meal-plans");
});

app.get("/shopping-list", isAuthenticated, (req, res) => {
    res.render("shopping-list");
});

app.get("/profile", isAuthenticated, async (req, res) => {
    const allergens = await getAllergens();
    const selectedAllergenIds = new Set(
        (req.session.user.allergies || "")
            .split(",")
            .map((allergenId) => allergenId.trim())
            .filter(Boolean)
    );
    const selectedAllergens = allergens.filter(
        (allergen) => selectedAllergenIds.has(String(allergen.allergen_id))
    );

    res.render("profile", {
        user: req.session.user,
        selectedAllergens,
        message: req.query.message
    });
});

app.get("/update-profile", isAuthenticated, async (req, res) => {
    const allergens = await getAllergens();

    res.render("profile-edit", {
        user: req.session.user,
        allergens,
        message: req.query.message
    });
});

app.post("/profile", isAuthenticated, async (req, res) => {
    const allergens = await getAllergens();
    const validAllergenIds = new Set(
        allergens.map((allergen) => String(allergen.allergen_id))
    );
    const submittedAllergies = req.body.allergies;
    const additionalNotes = req.body.additional_notes;
    const newPassword = req.body.newPassword;
    const confirmPassword = req.body.confirmPassword;
    const selectedAllergies = submittedAllergies === undefined
        ? []
        : Array.isArray(submittedAllergies)
            ? submittedAllergies
            : [submittedAllergies];

    const renderProfileEditError = (message, status = 400) => res.status(status).render(
        "profile-edit",
        {
            user: {
                ...req.session.user,
                allergies: selectedAllergies
                    .filter((allergy) => typeof allergy === "string")
                    .join(", "),
                additional_notes: typeof additionalNotes === "string"
                    ? additionalNotes
                    : req.session.user.additional_notes
            },
            allergens,
            message
        }
    );

    if (selectedAllergies.some(
        (allergyId) => typeof allergyId !== "string" || !validAllergenIds.has(allergyId)
    )) {
        return renderProfileEditError("Invalid allergy selection.");
    }

    if (typeof additionalNotes !== "string") {
        return renderProfileEditError("Please enter valid additional notes.");
    }

    if (typeof newPassword !== "string" || typeof confirmPassword !== "string") {
        return renderProfileEditError("Please enter a valid password.");
    }

    const allergiesText = [...new Set(selectedAllergies)].join(", ");
    const shouldChangePassword = newPassword.length > 0 || confirmPassword.length > 0;

    if (shouldChangePassword && newPassword !== confirmPassword) {
        return renderProfileEditError("The new passwords do not match.");
    }

    if (shouldChangePassword && newPassword.length < 4) {
        return renderProfileEditError("The new password must be at least 4 characters.");
    }

    try {
        const passwordHash = shouldChangePassword
            ? await bcrypt.hash(newPassword, 12)
            : null;

        await updateUserProfile(
            req.session.user.user_id,
            allergiesText,
            additionalNotes,
            passwordHash
        );
        req.session.user.allergies = allergiesText;
        req.session.user.additional_notes = additionalNotes;
        if (passwordHash) {
            req.session.user.password_hash = passwordHash;
        }
        const message = encodeURIComponent("Profile updated successfully.");
        return res.redirect(`/profile?message=${message}`);
    } catch (error) {
        console.error("Profile update failed:", error);
        return renderProfileEditError("Unable to update your profile.", 500);
    }
});

// Admin routes
app.get("/admin", async function (req, res) {
    const users = await getUsers();
    res.render("useradmin", { users, message: req.query.message });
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
    const message = encodeURIComponent("${userId} successfully deleted");
    res.redirect(`/admin?message=${message}`);
    // res.redirect("/admin");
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

function isAuthenticated(req, res, next) {
    if (!req.session.authenticated) {
        const message = encodeURIComponent("Please log in");
        res.redirect(`/login?message=${message}`);
    } else {
        next();
    }
}

// User Functions
async function getUsers() {
    let sql = `SELECT *
               FROM users`;
    const [rows] = await pool.query(sql);
    return rows;
}

async function getUserByUsername(username) {
    let [users] = await pool.query(
        "SELECT * FROM users WHERE username = ?",
        [username]
    );
    return users[0];
}

async function getAllergiesByUsername(username) {
    let sql = `SELECT allergies
               FROM users
               WHERE username = ?`;
    let [allergies] = await pool.query(sql, [username]);
    return allergies[0]?.allergies || [];
}

async function updateUserProfile(userId, allergies, additionalNotes, passwordHash) {
    const sql = passwordHash
        ? `UPDATE users
           SET allergies = ?, additional_notes = ?, password_hash = ?
           WHERE user_id = ?`
        : `UPDATE users
           SET allergies = ?, additional_notes = ?
           WHERE user_id = ?`;
    const params = passwordHash
        ? [allergies, additionalNotes, passwordHash, userId]
        : [allergies, additionalNotes, userId];
    await pool.query(sql, params);
}

async function getAllergens() {
    const [allergens] = await pool.query(
        "SELECT allergen_id, name, icon FROM allergens ORDER BY name"
    );
    return allergens;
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
