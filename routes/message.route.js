import express, { application } from "express";
const router = express.Router();
import { verifyJWT } from "../middlewares/auth.middleware.js";
import {
    getAllMessages,
    sendMessage,
    deleteMessage
} from "../controllers/message.controller.js";
router.use(verifyJWT);
router.route("/:chatId").get(getAllMessages).post(sendMessage);
router.route("/:chatId/:messageId").delete(deleteMessage);
export default router;
