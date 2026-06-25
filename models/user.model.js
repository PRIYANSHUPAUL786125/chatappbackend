import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        username: {
            type: String,
            required: true,
            trim: true,
            minlength: 3,
            maxlength: 30,
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            index: true,
        },

        password: {
            type: String,
            required: true,
            select: false, // hide by default
        },

        avatar: {
            type: String,
            default: "",
        },

        refreshToken: {
            type: String,
            select: false,
        },

        isVerified: {
            type: Boolean,
            default: false,
        },
        lastSeen: {
            type: Date,
            default: Date.now,
        },
    },
    {
        timestamps: true,
    },
);


import bcrypt from "bcrypt";

userSchema.pre("save", async function () {
  if (!this.isModified("password"))
    return 

  this.password = await bcrypt.hash(
    this.password,
    12
  );

});

import jwt from "jsonwebtoken";

userSchema.methods.generateAccessToken =
  function () {
    return jwt.sign(
      {
        _id: this._id,
      },
      process.env.ACCESS_TOKEN_SECRET,
      {
        expiresIn: "15m",
      }
    );
  };

userSchema.methods.generateRefreshToken =
  function () {
    return jwt.sign(
      {
        _id: this._id,
      },
      process.env.REFRESH_TOKEN_SECRET,
      {
        expiresIn: "7d",
      }
    );
  };
userSchema.methods.isPasswordCorrect =
  async function (password) {
    // console.log(this.password);
    return await bcrypt.compare(
      password,
      this.password
    );
  };
export const User = mongoose.model("User", userSchema);