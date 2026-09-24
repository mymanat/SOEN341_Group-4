const express = require('express');

const cors = require('cors');

require('dotenv').config();

const PORT = 5000;
const app = express();

app.use(cors());

app.use(express.json());

app.get("/", (req, res) => {
    res.json({
        message: "CareerConnect API running"
    });
});

const server = app.listen(PORT, () => {
    console.log(`Listening on port ${PORT}.`);
});

module.exports = server;