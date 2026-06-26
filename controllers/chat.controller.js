import { User } from "../models/user.model.js";
import { Message } from "../models/message.model.js";
import { Chat } from "../models/chat.model.js";
import { signupSchema, loginSchema } from "../validators/auth.validators.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import { generateAccessAndRefreshToken } from "../utils/generateTokens.js";
import { createGroupChatSchema } from "../validators/chat.validators.js";
import jwt from "jsonwebtoken";
export const getAllChat = asyncHandler(async (req, res) => {
    const userId = req.user._id;
    const chat = await Chat.find({
        participants: userId,
    }).populate("participants","username email image");
    res.status(201).json(new ApiResponse(201, chat, "all the chats of user"));
});
export const searchAvailUsers = asyncHandler(async (req, res) => {
    const { username } = req.query;
    if (!username) {
        throw new ApiError("username is required");
    }
    const users = await User.find({
        username: { $regex: username, $options: "i" }, //this is for regular expression search
    });
    res.status(200).json(
        new ApiResponse(201, users, "all the users with username"),
    );
});
export const createOrGetAOneOnOneChat = asyncHandler(async (req, res) => {
    const {  receiverId} = req.params;
    // console.log(receiverId);
    const senderId = req.user._id;
    const user = await User.findById(receiverId);
    if (!user) {
        throw new ApiError(401, "user doesnt exists");
    }
    let chat = await Chat.find({
        participants: { $all: [ receiverId, senderId] },
        isGroup: false,
    });
    if (chat.length === 0) {
        chat = await Chat.create({
            participants: [receiverId, senderId],
        });
    }
    res.status(200).json(
        new ApiResponse(
            200,
            chat,
            "chat have been created or get successfully",
        ),
    );
});
export const createAGroupChat = asyncHandler(async (req, res) => {
    const { name, participants, image } = req.validatedData;

    const uniqueParticipants = [
        ...new Set([req.user._id.toString(), ...participants]),
    ];

    const groupChat = await Chat.create({
        name,
        isGroup: true,
        participants: uniqueParticipants,
        admins: [req.user._id],
        image: image || "",
    });

    const createdGroup = await Chat.findById(groupChat._id)
        .populate("participants")
        .populate("admins"); //one to many relationship

    return res
        .status(201)
        .json(
            new ApiResponse(
                201,
                createdGroup,
                "Group chat created successfully",
            ),
        );
});
export const getGroupChatDetails = asyncHandler(async (req, res) => {
    const groupId = req.params;
    if (!groupId) {
        throw new ApiError(401, "groupid is required");
    }
    const group = await Chat.findById(groupId);
    if (!group) {
        throw new ApiError(401, "group doesnt exist");
    }
    res.status(200).json(new ApiResponse(200, group, "this is the reqd group"));
});
export const renameGroupChat = asyncHandler(async (req, res) => {
    const { chatId } = req.params;
    const { name } = req.validatedData;

    const chat = await Chat.findById(chatId);

    if (!chat) {
        throw new ApiError(404, "Chat not found");
    }

    if (!chat.isGroup) {
        throw new ApiError(400, "This is not a group chat");
    }

    const isAdmin = chat.admins.some(
        (adminId) => adminId.toString() === req.user._id.toString(),
    );

    if (!isAdmin) {
        throw new ApiError(403, "Only admins can rename the group");
    }

    chat.name = name;
    await chat.save();

    res.status(200).json(
        new ApiResponse(200, chat, "Group renamed successfully"),
    );
});
export const deleteGroupChat = asyncHandler(async (req, res) => {
    const { chatId } = req.params;

    const chat = await Chat.findById(chatId);

    if (!chat) {
        throw new ApiError(404, "Group chat not found");
    }

    if (!chat.isGroup) {
        throw new ApiError(400, "This is not a group chat");
    }

    const isAdmin = chat.admins.some(
        (adminId) => adminId.toString() === req.user._id.toString(),
    );

    if (!isAdmin) {
        throw new ApiError(403, "Only admins can delete the group");
    }
    await Message.deleteMany({
        chat: chatId,
    });
    await Chat.findByIdAndDelete(chatId);

    return res
        .status(200)
        .json(new ApiResponse(200, null, "Group chat deleted successfully"));
});
export const addNewParticipantInGroupChat = asyncHandler(async (req, res) => {
    const { chatId, participantId } = req.params;

    const chat = await Chat.findById(chatId);

    if (!chat) {
        throw new ApiError(404, "Group chat not found");
    }

    if (!chat.isGroup) {
        throw new ApiError(400, "This is not a group chat");
    }

    const isAdmin = chat.admins.some(
        (adminId) => adminId.toString() === req.user._id.toString(),
    );

    if (!isAdmin) {
        throw new ApiError(403, "Only admins can add participants");
    }

    const alreadyParticipant = chat.participants.some(
        (id) => id.toString() === participantId,
    );

    if (alreadyParticipant) {
        throw new ApiError(400, "User is already a participant");
    }

    chat.participants.push(participantId);

    await chat.save();

    const updatedChat = await Chat.findById(chatId)
        .populate("participants", "username avatar")
        .populate("admins", "username avatar");

    return res
        .status(200)
        .json(
            new ApiResponse(200, updatedChat, "Participant added successfully"),
        );
});

export const removeParticipantFromGroupChat = asyncHandler(async (req, res) => {
    const { chatId, participantId } = req.params;

    const chat = await Chat.findById(chatId);

    if (!chat) {
        throw new ApiError(404, "Group chat not found");
    }

    if (!chat.isGroup) {
        throw new ApiError(400, "This is not a group chat");
    }

    const isCurrentUserAdmin = chat.admins.some(
        (adminId) => adminId.toString() === req.user._id.toString(),
    );

    if (!isCurrentUserAdmin) {
        throw new ApiError(403, "Only admins can remove participants");
    }

    // Admin should use leaveGroupChat instead
    if (participantId === req.user._id.toString()) {
        throw new ApiError(400, "Use leave group endpoint to leave the group");
    }

    const isParticipant = chat.participants.some(
        (id) => id.toString() === participantId,
    );

    if (!isParticipant) {
        throw new ApiError(404, "User is not a participant of this group");
    }

    const isTargetAdmin = chat.admins.some(
        (adminId) => adminId.toString() === participantId,
    );

    if (isTargetAdmin) {
        throw new ApiError(400, "Admin cannot be removed from the group");
    }

    chat.participants = chat.participants.filter(
        (id) => id.toString() !== participantId,
    );

    await chat.save();

    const updatedChat = await Chat.findById(chatId)
        .populate("participants", "username avatar")
        .populate("admins", "username avatar");

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                updatedChat,
                "Participant removed successfully",
            ),
        );
});

export const leaveGroupChat = asyncHandler(async (req, res) => {
    const { chatId } = req.params;
    const userId = req.user._id.toString();

    const chat = await Chat.findById(chatId);

    if (!chat) {
        throw new ApiError(404, "Group chat not found");
    }

    if (!chat.isGroup) {
        throw new ApiError(400, "This is not a group chat");
    }

    const isParticipant = chat.participants.some(
        (id) => id.toString() === userId,
    );

    if (!isParticipant) {
        throw new ApiError(403, "You are not a participant of this group");
    }

    const isAdmin = chat.admins.some((id) => id.toString() === userId);

    if (isAdmin) {
        if (chat.admins.length === 1) {
            await chat.deleteOne();
            await Message.deleteMany({ chat: chatId });
            return res
                .status(200)
                .json(
                    new ApiResponse(
                        200,
                        null,
                        "Group deleted because the last admin left",
                    ),
                );
        }

        chat.admins = chat.admins.filter((id) => id.toString() !== userId);
    }

    chat.participants = chat.participants.filter(
        (id) => id.toString() !== userId,
    );

    await chat.save();
    await Message.deleteMany({ chat: chatId });
    return res
        .status(200)
        .json(new ApiResponse(200, chat, "Left group successfully"));
});

export const deleteOneOnOneChat = asyncHandler(async (req, res) => {
  const { chatId } = req.params;
  const userId = req.user._id.toString();

  const chat = await Chat.findById(chatId);

  if (!chat) {
    throw new ApiError(404, "Chat not found");
  }

  if (chat.isGroup) {
    throw new ApiError(
      400,
      "Use the group delete endpoint for group chats"
    );
  }

  const isParticipant = chat.participants.some(
    (id) => id.toString() === userId
  );

  if (!isParticipant) {
    throw new ApiError(
      403,
      "You are not a participant of this chat"
    );
  }

  await Message.deleteMany({ chat: chatId });
  await chat.deleteOne();

  return res.status(200).json(
    new ApiResponse(
      200,
      null,
      "One-on-one chat deleted successfully"
    )
  );
});