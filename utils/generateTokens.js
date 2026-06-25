import { User } from "../models/user.model.js";
export const generateAccessAndRefreshToken =
  async (userId) => {
    const user =
      await User.findById(userId);

    const accessToken =
      user.generateAccessToken();

    const refreshToken =
      user.generateRefreshToken();

    user.refreshToken =
      refreshToken;

    await user.save({
      validateBeforeSave: false,
    });

    return {
      accessToken,
      refreshToken,
    };
  };