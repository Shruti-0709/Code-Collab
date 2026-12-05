const express = require('express');
const http = require('http');
const { Server } = require("socket.io");
const path = require('node:path');
const cors = require('cors');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 5001;

const roomCode = new Map();

app.use(cors());
app.use(express.json());

app.post('/save-code', (req, res) => {
    const { roomId, code } = req.body ?? {};
    if (typeof roomId !== 'string' || !roomId || roomId.length > 128 ||
        typeof code !== 'string' || code.length > 50000) {
        return res.status(400).json({ success: false, message: 'Invalid room or code.' });
    }
    roomCode.set(roomId, code);
    return res.json({ success: true, message: 'Code saved for this session.' });
});

app.get('/get-code/:roomId', (req, res) => {
    const code = roomCode.get(req.params.roomId);
    if (code === undefined) {
        return res.status(404).json({ success: false, message: 'No code found for this room.' });
    }
    return res.json({ success: true, code });
});

let compilerDay;
let compilerRequests = 0;

app.post('/api/execute', async (req, res) => {
    const { code, languageChoice, inputData = '' } = req.body ?? {};
    if (typeof code !== 'string' || !code || code.length > 50000 ||
        !/^\d{1,3}$/.test(String(languageChoice)) ||
        typeof inputData !== 'string' || inputData.length > 10000) {
        return res.status(400).json({ success: false, output: 'Invalid code execution request.' });
    }

    const day = new Date().toISOString().slice(0, 10);
    if (compilerDay !== day) {
        compilerDay = day;
        compilerRequests = 0;
    }
    if (compilerRequests >= 50) {
        return res.status(429).json({ success: false, output: 'Daily code execution limit reached.' });
    }
    compilerRequests += 1;

    try {
        const response = await fetch('https://code-compiler.p.rapidapi.com/v2', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-RapidAPI-Host': 'code-compiler.p.rapidapi.com',
                'X-RapidAPI-Key': process.env.RAPIDAPI_KEY,
            },
            body: JSON.stringify({ Program: code, LanguageChoice: String(languageChoice), Input: inputData }),
            signal: AbortSignal.timeout(15000),
        });
        const result = await response.json();
        if (!response.ok || result.Result === undefined) throw new Error('Compiler request failed');
        return res.json({ success: true, output: result.Result || 'No output received.' });
    } catch {
        return res.status(502).json({ success: false, output: 'The compiler is unavailable. Try again shortly.' });
    }
});

app.get('/health', (_req, res) => {
    res.json({ ready: true });
});

if (process.env.NODE_ENV === 'production') {
    const clientBuild = path.resolve(__dirname, '../client/build');
    app.use(express.static(clientBuild));
    app.get('*', (_req, res) => res.sendFile(path.join(clientBuild, 'index.html')));
}

// Set up socket.io for real-time collaboration
const userSocketMap = {};

const getAllConnectedClients = (roomId) => {
    return Array.from(io.sockets.adapter.rooms.get(roomId) || []).map((socketId) => {
        return {
            socketId,
            username: userSocketMap[socketId]?.username,
        };
    });
};

io.on("connection", (socket) => {
    socket.on("join", ({ roomId, username }) => {
        userSocketMap[socket.id] = { username, roomId };
        socket.join(roomId);
    
        const clients = getAllConnectedClients(roomId);
        clients.forEach(({ socketId }) => {
            io.to(socketId).emit("joined", {
                clients,
                username,
                socketId: socket.id,
            });
        });

        const code = roomCode.get(roomId);
        if (code !== undefined) socket.emit('code-change', { code });
    });

    socket.on('code-change', ({ roomId, code }) => {
        if (!socket.rooms.has(roomId) || typeof code !== 'string' || code.length > 50000) return;
        roomCode.set(roomId, code);
        socket.to(roomId).emit('code-change', { code });
    });

    socket.on('sync-code', ({ socketId, code }) => {
        io.to(socketId).emit("code-change", { code });
    });

    socket.on("newMessage", ({ username, message }) => {
        const roomId = userSocketMap[socket.id]?.roomId;
        io.to(roomId).emit("newMessage", { username, message });
    });

    socket.on("disconnect", () => {
        const { username, roomId } = userSocketMap[socket.id] || {};
        if (roomId) {
            socket.to(roomId).emit("userLeft", {
                socketId: socket.id,
                username,
            });
        }
        delete userSocketMap[socket.id];
    });
});

if (!process.env.RAPIDAPI_KEY) {
    console.error('Set RAPIDAPI_KEY before starting the server.');
    process.exitCode = 1;
} else {
    server.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
}
