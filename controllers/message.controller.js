import { Chat } from "../models/chat.model.js";
import { Message } from "../models/message.model.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import { emitSocketEvent } from "../socket/index.js";

export const getAllMessages = asyncHandler(async (req, res) => {
    const { chatId } = req.params;

    const chat = await Chat.findById(chatId);

    if (!chat) {
        throw new ApiError(404, "Chat not found");
    }

    const isParticipant = chat.participants.some(
        (id) => id.toString() === req.user._id.toString(),
    );

    if (!isParticipant) {
        throw new ApiError(403, "You are not a participant of this chat");
    }

    const messages = await Message.find({
        chat: chatId,
    }).populate("chat")
        .populate("sender", "username email")
        .sort({ createdAt: 1 });
        // console.log(messages);
    return res
        .status(200)
        .json(new ApiResponse(200, messages, "Messages fetched successfully"));
});

export const sendMessage = asyncHandler(async (req, res) => {
    const { chatId } = req.params;
    const { content } = req.body;

    if (!content?.trim()) {
        throw new ApiError(400, "Message content is required");
    }

    const chat = await Chat.findById(chatId);

    if (!chat) {
        throw new ApiError(404, "Chat not found");
    }

    const isParticipant = chat.participants.some(
        (id) => id.toString() === req.user._id.toString(),
    );

    if (!isParticipant) {
        throw new ApiError(403, "You are not a participant of this chat");
    }

    const message = await Message.create({
        sender: req.user._id,
        chat: chatId,
        content,
    });

    const populatedMessage = await Message.findById(message._id).populate(
        "sender",
        "username email",
    );

    emitSocketEvent(req, chatId, "new-message", populatedMessage);

    return res
        .status(201)
        .json(
            new ApiResponse(201, populatedMessage, "Message sent successfully"),
        );
});
export const deleteMessage = asyncHandler(async (req, res) => {
  const { chatId, messageId } = req.params;

  const chat = await Chat.findById(chatId);

  if (!chat) {
    throw new ApiError(404, "Chat not found");
  }

  const isParticipant = chat.participants.some(
    (id) => id.toString() === req.user._id.toString()
  );

  if (!isParticipant) {
    throw new ApiError(
      403,
      "You are not a participant of this chat"
    );
  }

  const message = await Message.findById(messageId);

  if (!message) {
    throw new ApiError(404, "Message not found");
  }

  if (
    message.sender.toString() !==
    req.user._id.toString()
  ) {
    throw new ApiError(
      403,
      "You can only delete your own messages"
    );
  }
if (message.chat.toString() !== chatId) {
    throw new ApiError(
        400,
        "Message does not belong to this chat"
    );
}
  await Message.findByIdAndDelete(messageId);

  emitSocketEvent(
    req,
    chatId,
    "message-deleted",
    {
      messageId,
    }
  );

  return res.status(200).json(
    new ApiResponse(
      200,
      null,
      "Message deleted successfully"
    )
  );
});
