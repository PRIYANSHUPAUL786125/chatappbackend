import mongoose from "mongoose";

const attachmentSchema = new mongoose.Schema(
  {
    url: String,

    type: {
      type: String,
      enum: [
        "image",
        "video",
        "audio",
        "document",
      ],
    },

    size: Number,
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    chat: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Chat",
      required: true,
      index: true,
    },

    content: {
      type: String,
      trim: true,
      maxlength: 5000,
    },

    attachments: [attachmentSchema],

  },
  {
    timestamps: true,
  }
);

messageSchema.index({ chat: 1, createdAt: -1 });

export const Message = mongoose.model(
  "Message",
  messageSchema
);