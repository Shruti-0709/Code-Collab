# Code-Collab

Code-Collab is a real-time collaborative coding platform built using the React, Node.js, and Express. It allows multiple users to join a shared coding room using a unique room ID, collaborate on code in real time, and communicate through an integrated chat system.

## Features
Real-time collaborative code editing using Socket.IO
Room-based coding sessions with unique room IDs
Integrated real-time chat between connected users
Syntax-highlighted code editor powered by CodeMirror
Code execution support using an external API
Responsive frontend built with React
Backend powered by Node.js and Express

## Tech Stack
Express.js
React.js
Node.js
Socket.IO
CodeMirror


## Run the Project

Backend
cd server
npm install
npm start

## Frontend

cd client
npm install
npm start

## Hosting on Render

Deploy the repository as a Blueprint using `render.yaml`. The free web service
serves the React build, Express API, and Socket.IO on the same origin.

Set this value in Render's environment settings:

- `RAPIDAPI_KEY`: API key for the Code Compiler subscription. Keep this on the server.

Code execution is limited to 50 requests per day per running server process.
Set limits with the API provider as well, since a service restart resets the in-process counter.
Room code is held in memory and resets when the service restarts.
