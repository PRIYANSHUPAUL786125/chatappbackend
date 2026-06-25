import * as cookie from "cookie";
import jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";

export const initializeSocketIO = (io) => {
  io.on("connection", async (socket) => {
    try {
      const cookies = cookie.parse(
        socket.handshake.headers.cookie || ""
      );

      const token = cookies.accessToken;

      if (!token) {
        return socket.disconnect();
      }

      const decoded = jwt.verify(
        token,
        process.env.ACCESS_TOKEN_SECRET
      );

      const user = await User.findById(decoded._id);

      if (!user) {
        return socket.disconnect();
      }

      socket.user = user;

      console.log(
        `${user.username} connected`
      );

      socket.on("join-chat", (chatId) => {
        socket.join(chatId);

        console.log(
          `${user.username} joined ${chatId}`
        );
      });

      socket.on("disconnect", () => {
        console.log(
          `${user.username} disconnected`
        );
      });
    } catch (error) {
      console.log(error.message);
      socket.disconnect();
    }
  });
};
export const emitSocketEvent = (req, roomId, event, payload) => {
  req.app.get("io").in(roomId).emit(event, payload);
};