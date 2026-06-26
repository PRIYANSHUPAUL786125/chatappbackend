import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";

const verifyJWT = asyncHandler(async (req, res, next) => {
    const token =
        req.cookies?.accessToken ||
        req.header("Authorization")?.replace(
            "Bearer ",
            ""
        );

    if (!token) {
        throw new ApiError(
            401,
            "Unauthorized request"
        );
    }

    let decoded;
    try {
        // Wrap the verification so we can safely intercept JWT-specific errors
        decoded = jwt.verify(
            token,
            process.env.ACCESS_TOKEN_SECRET
        );
    } catch (error) {
        if (error.name === "TokenExpiredError") {
            // This ensures your frontend interceptor catches a 401 status code
            throw new ApiError(401, "jwt expired"); 
        }
        throw new ApiError(401, "Invalid access token");
    }

    const user = await User.findById(
        decoded._id
    ).select("-password -refreshToken");

    if (!user) {
        throw new ApiError(
            401,
            "Invalid access token"
        );
    }

    req.user = user;
    next();
});

export { verifyJWT };