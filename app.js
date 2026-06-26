import express from "express";
import { Server } from "socket.io";
import { initializeSocketIO } from "./socket/index.js";
import http from "node:http";
import { configDotenv } from "dotenv";
import cors from "cors";
import morgan from "morgan";
configDotenv();
const app = express();
import authRouter from "./routes/auth.route.js";
import connectDB from "./config/db.js";
import cookieParser from "cookie-parser";
import chatRouter from "./routes/chat.route.js";
import messageRouter from "./routes/message.route.js";
app.use(
    cors({
        origin: "http://localhost:5173",
        credentials: true,
    }),
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(morgan("dev"));
connectDB();
app.use("/api/auth", authRouter);
app.use("/api/chat", chatRouter);
app.use("/api/message", messageRouter);
const port = process.env.PORT || 3000;
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "http://localhost:5173",
        credentials: true,
    },
});
app.set("io", io);
initializeSocketIO(io);
server.listen(port, () => {
    console.log(`Server running on port ${port}`);
});

// io.on("connection", (socket) => {
//   console.log("Connected:", socket.id);

//   socket.on("disconnect", () => {
//     console.log("Disconnected:", socket.id);
//   });
// });
