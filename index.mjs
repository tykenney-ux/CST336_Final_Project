import express from 'express';
import mysql from 'mysql2/promise';
import fetch from 'node-fetch';
import 'dotenv/config';

const app = express();

app.set('view engine', 'ejs');
app.use(express.static('public'));

//for Express to get values using POST method
app.use(express.urlencoded({ extended: true }));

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

//routes
app.get('/', (req, res) => {
    res.render('index');
});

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

app.get("/dbTest", async (req, res) => {
    try {
        const [rows] = await pool.query("SELECT CURDATE()");
        res.send(rows);
    } catch (err) {
        console.error("Database error:", err);
        res.status(500).send("Database error");
    }
});//dbTest

app.listen(3000, () => {
    console.log("Express server running")
})