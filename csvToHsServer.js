// Required modules
const express = require('express');

const app = express();
app.use(express.json()); // To parse JSON bodies
app.use(express.urlencoded({ extended: true })); // To parse URL-encoded data
require('dotenv').config();
const PORT = process.env.PORT || 6000;

const Apiroutes=require("./route")
app.use('/CsvToHs', Apiroutes);

// Start the server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);

});
