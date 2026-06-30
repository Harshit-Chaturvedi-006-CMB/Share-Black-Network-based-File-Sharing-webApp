const express = require('express');
const multer = require('multer');
const cors = require('cors');
const os = require('os');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const UPLOADS_DIR = 'uploads';

// Ensure 'uploads' directory exists
if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR);
}

// Multer storage setup to retain original filenames
const storage = multer.diskStorage({
    destination: UPLOADS_DIR,
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname); // Unique filename
    }
});
const upload = multer({ storage });

app.use(cors());
app.use(express.json());
app.use(express.static(UPLOADS_DIR)); // Serve uploaded files
app.use(express.static('public')); // Serve frontend files
// console.log();
let messages = [];

// Get local IP address
const getLocalIP = () => {
    const interfaces = os.networkInterfaces();
    for (const iface of Object.values(interfaces)) {
        for (const details of iface) {
            if (details.family === 'IPv4' && !details.internal) {
                return details.address;
            }
        }
    }
    return 'localhost';
};
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'frontend.html'));
})

// 📌 Send a Message
app.post('/send-message', (req, res) => {
    const { text } = req.body;
    if (text) {
        messages.push(text);
    }
    res.json({ success: true, messages });
});

// 📌 Get Messages
app.get('/messages', (req, res) => {
    res.json(messages);
});

// 📌 Upload a File
app.post('/upload', upload.single('file'), (req, res) => {
    if (!req.file) return res.status(400).send('No file uploaded');
    res.json({ 
        success: true, 
        file: req.file.filename, 
        url: `http://${getLocalIP()}:${PORT}/${req.file.filename}` 
    });
});

// 📌 List Uploaded Files
app.get('/files', (req, res) => {
    fs.readdir(UPLOADS_DIR, (err, files) => {
        if (err) return res.status(500).send('Error reading files');
        res.json(files.map(file => `http://${getLocalIP()}:${PORT}/${file}`));
    });
});
// Endpoint to delete a file
app.delete('/delete/:filename', (req, res) => {
    const filePath = path.join(__dirname, 'uploads', req.params.filename);
    fs.unlink(filePath, (err) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Error deleting file' });
        }
        res.json({ success: true, message: 'File deleted' });
    });
});


// Start Server
app.listen(PORT, () => {
    const localIP = getLocalIP();
    console.log(`Server running at http://${localIP}:${PORT}`);
    
});


