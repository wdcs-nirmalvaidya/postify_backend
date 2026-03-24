import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import http from 'http';
import { Server } from 'socket.io';
import path from 'path';
import indexRouter from './routes/index.routes';
import { connectDB } from './config/database';
import connectMongoDb from './config/mongo';
import { socketHandler } from './socket/socket.handler';

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: ["http://localhost:3000", "http://localhost:3001", "http://127.0.0.1:3000"],
    methods: ["GET", "POST"],
    credentials: true
  }
});

const PORT = 4000;

app.use(cors());
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(express.json({ limit: '50mb' }));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.set('io', io);


app.use('/api', indexRouter);

app.get('/', (req, res) => {
  res.send('Hello from server.ts backend!');
});

// Socket handler
socketHandler(io);


const startServer = async () => {
  try {
    await connectDB();
    await connectMongoDb();

    // Sync database models
    const sequelize = require('./config/database').default;
    await sequelize.sync();

    server.listen(PORT, () => {
      console.log(`🚀 Server running at http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("❌ Failed to start server:", err);
    process.exit(1);
  }
};

startServer();

export { io };