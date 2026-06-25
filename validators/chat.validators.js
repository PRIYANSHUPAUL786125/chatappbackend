import { z } from "zod";

import mongoose from "mongoose";

export const receiverIdSchema = z.object({
    receiverId: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId"),
});

export const createGroupChatSchema = z.object({
    name: z.string().trim().min(1, "Group name is required"),

    participants: z
        .array(
            z
                .string()
                .refine((id) => mongoose.Types.ObjectId.isValid(id), {
                    message: "Invalid participant id",
                }),
        )
        .min(1, "At least one participant is required"),

    image: z.string().optional(),
});
const renameGroupSchema = z.object({
  name: z.string().trim().min(1, "Group name is required"),
});