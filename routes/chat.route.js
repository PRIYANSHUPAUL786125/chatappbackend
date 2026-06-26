import express, { application } from "express";
const router = express.Router();
import { verifyJWT } from "../middlewares/auth.middleware.js";
import {
    getAllChat,
    searchAvailUsers,
    createOrGetAOneOnOneChat,
    createAGroupChat,
    getGroupChatDetails,
    renameGroupChat,
    deleteGroupChat,
    addNewParticipantInGroupChat,
    removeParticipantFromGroupChat,
    deleteOneOnOneChat,
    leaveGroupChat,
} from "../controllers/chat.controller.js";
import { validate } from "../middlewares/zod.middleware.js";
import { createGroupChatSchema } from "../validators/chat.validators.js";
import { validateReceiverId } from "../middlewares/validateId.middleware.js";
router.use(verifyJWT);
router.route("/").get(getAllChat);
router.route("/users").get(searchAvailUsers);
router
    .route("/users/:receiverId")
    .get(validateReceiverId, createOrGetAOneOnOneChat);
router.route("/group").post(validate(createGroupChatSchema), createAGroupChat);
router
    .route("/group/:chatId")
    .get(getGroupChatDetails)
    .patch(renameGroupChat)
    .delete(deleteGroupChat);
router
    .route("/group/:chatId/:participantId")
    .post(addNewParticipantInGroupChat)
    .delete(removeParticipantFromGroupChat);
router.route("/leave/group/:chatId").delete(leaveGroupChat);
router.route("/remove/:chatId").delete(deleteGroupChat);

export default router;
