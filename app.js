const express = require('express');
const multer = require('multer');
const path = require('path');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const winston = require('winston');

// Inițializăm aplicația Express
const app = express();

// Creăm folderul de loguri dacă nu există
if (!fs.existsSync('logs')) {
    fs.mkdirSync('logs');
}

// Configurăm logger-ul cu winston
const logger = winston.createLogger({
    level: 'info',
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
    ),
    transports: [
        new winston.transports.File({ filename: 'logs/app.log' }),
        new winston.transports.Console()
    ]
});

// Conectăm sau creăm baza de date SQLite
const db = new sqlite3.Database('./userDatabase.db', (err) => {
    if (err) {
        logger.error({
            message: 'Database connection error',
            error: err.message
        });
        return console.error(err.message);
    }
    logger.info({
        message: 'Connected to the SQLite database'
    });
});

// Creăm tabelul de utilizatori dacă nu există deja
db.run(`
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE,
        email TEXT UNIQUE,
        password TEXT,
        firstName TEXT,
        lastName TEXT,
        displayName TEXT,
        websiteUrl TEXT,
        profilePic TEXT
    )
`, (err) => {
    if (err) {
        logger.error({
            message: 'Error creating users table',
            error: err.message
        });
    } else {
        logger.info({ message: 'Users table is ready.' });
    }
});

// Configurare pentru încărcarea imaginilor
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'profile/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });

// Setăm body-parser pentru a prelua datele din formular
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));

// Middleware pentru logging-ul request-urilor și răspunsurilor
app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
        const duration = Date.now() - start;
        logger.info({
            message: 'Completed request',
            method: req.method,
            url: req.originalUrl,
            ip: req.ip,
            statusCode: res.statusCode,
            duration: `${duration}ms`
        });
    });
    next();
});

// Ruta pentru pagina principală cu bara de search
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '/views/search.html'));
});

app.post('/search', (req, res) => {
    const searchTerm = req.body.searchTerm;

    db.all(`SELECT * FROM users WHERE firstName LIKE ? OR lastName LIKE ?`, [`%${searchTerm}%`, `%${searchTerm}%`], (err, rows) => {
        if (err) {
            logger.error({
                message: 'Error searching users in database',
                error: err.message
            });
            return res.status(500).send('Error searching users.');
        }

        let resultHtml = '';
        if (rows.length > 0) {
            rows.forEach(row => {
                resultHtml += `<p>Username: ${row.username}, Name: ${row.firstName} ${row.lastName}</p>`;
            });
        } else {
            resultHtml = '<p>No users found.</p>';
        }

        // Aici trimitem rezultatele direct în răspuns
        res.send(`
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Search Results</title>
                <style>
                    body { font-family: Arial, sans-serif; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; text-align: center; }
                    button { padding: 10px 20px; background-color: #007BFF; color: white; border: none; cursor: pointer; margin: 10px; }
                    button:hover { background-color: #0056b3; }
                </style>
            </head>
            <body>
                <div class="container">
                    <h1>Search Results</h1>
                    <div class="result">${resultHtml}</div>
                    <button onclick="window.location.href='/register'">Add New User</button>
                    <button onclick="window.location.href='/'">Return to Search</button> <!-- New Button -->
                </div>
            </body>
            </html>

        `);
    });
});

// Ruta pentru pagina de înregistrare (aceeași ca înainte)
app.get('/register', (req, res) => {
    res.sendFile(path.join(__dirname, '/views/index.html'));
});

// Ruta pentru trimiterea formularului de înregistrare
app.post('/register', upload.single('profilePic'), (req, res) => {
    const { username, email, password, firstName, lastName, displayName, websiteUrl } = req.body;
    const profilePic = req.file ? req.file.filename : null;

    logger.info({
        message: 'Received registration data',
        method: req.method,
        url: req.originalUrl,
        ip: req.ip,
        body: req.body,
        file: req.file ? req.file.filename : 'No file uploaded'
    });

    const query = `
        INSERT INTO users (username, email, password, firstName, lastName, displayName, websiteUrl, profilePic)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;
    db.run(query, [username, email, password, firstName, lastName, displayName, websiteUrl, profilePic], function(err) {
        if (err) {
            logger.error({
                message: 'Error saving user to database',
                error: err.message,
                method: req.method,
                url: req.originalUrl,
                ip: req.ip
            });
            res.status(500).send('Error saving user to the database.');
        } else {
            logger.info({
                message: `User registered successfully`,
                userId: this.lastID,
                username: username,
                method: req.method,
                url: req.originalUrl,
                ip: req.ip
            });
            res.status(201).send('User registered successfully!');
        }
    });
});

// Pornim serverul
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    logger.info({
        message: `Server started`,
        port: PORT,
        timestamp: new Date().toISOString()
    });
});
