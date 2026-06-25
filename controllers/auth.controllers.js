import { User } from "../models/user.model.js";
import { signupSchema,loginSchema } from "../validators/auth.validators.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import { generateAccessAndRefreshToken } from "../utils/generateTokens.js";
import jwt from "jsonwebtoken";

const signupController = asyncHandler(async (req, res) => {
    const parsedData = signupSchema.safeParse(req.body);

    if (!parsedData.success) {
        throw new ApiError(400, parsedData.error.issues[0].message);
    }

    const { username, email, password } = parsedData.data;

    const existingUser = await User.findOne({ email });

    if (existingUser) {
        throw new ApiError(409, "User already exists");
    }

    const user = await User.create({
        username,
        email,
        password,
    });
    if (!user) {
        throw new ApiError(500, "Failed to create user");
    }

    const { accessToken, refreshToken } = await generateAccessAndRefreshToken(
        user._id,
    );

    const createdUser = await User.findById(user._id).select(
        "-password -refreshToken",
    );

    const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    };

    return res
        .status(201)
        .cookie("accessToken", accessToken, cookieOptions)
        .cookie("refreshToken", refreshToken, cookieOptions)
        .json(
            new ApiResponse(
                201,
                {
                    user: createdUser,
                },
                "User registered successfully",
            ),
        );
});
const loginController = asyncHandler(async (req, res) => {
    const parsedData = loginSchema.safeParse(req.body);

    if (!parsedData.success) {
        throw new ApiError(
            400,
            parsedData.error.issues[0].message
        );
    }

    const { email, password } = parsedData.data;

    const user = await User.findOne({ email }).select("+password");

    if (!user) {
        throw new ApiError(401, "Invalid email or password");
    }
    // console.log(password);
    const isPasswordValid =
        await user.isPasswordCorrect(password);

    if (!isPasswordValid) {
        throw new ApiError(401, "Invalid email or password");
    }

    const { accessToken, refreshToken } =
        await generateAccessAndRefreshToken(user._id);

    const loggedInUser = await User.findById(user._id).select(
        "-password -refreshToken"
    );

    const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite:
            process.env.NODE_ENV === "production"
                ? "none"
                : "lax",
    };

    return res
        .status(200)
        .cookie("accessToken", accessToken, cookieOptions)
        .cookie("refreshToken", refreshToken, cookieOptions)
        .json(
            new ApiResponse(
                200,
                {
                    user: loggedInUser,
                },
                "Login successful"
            )
        );
});
const logoutController = asyncHandler(async (req, res) => {
    console.log(req.user)
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $unset: {
                refreshToken: 1,
            },
        },
        {
            new: true,
        }
    );

    const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite:
            process.env.NODE_ENV === "production"
                ? "none"
                : "lax",
    };

    return res
        .status(200)
        .clearCookie("accessToken", cookieOptions)
        .clearCookie("refreshToken", cookieOptions)
        .json(
            new ApiResponse(
                200,
                {},
                "Logged out successfully"
            )
        );
});
const refreshAccessTokenController = asyncHandler(
    async (req, res) => {
        const incomingRefreshToken =
            req.cookies?.refreshToken ||
            req.body?.refreshToken;

        if (!incomingRefreshToken) {
            throw new ApiError(
                401,
                "Refresh token is required"
            );
        }

        try {
            const decoded = jwt.verify(
                incomingRefreshToken,
                process.env.REFRESH_TOKEN_SECRET
            );

            console.log(decoded)
            const user = await User.findById(
                decoded._id
            ).select("+refreshToken");

            if (!user) {
                throw new ApiError(
                    401,
                    "Invalid refresh token"
                );
            }

            if (
                user.refreshToken !==
                incomingRefreshToken
            ) {
                throw new ApiError(
                    401,
                    "Refresh token expired or reused"
                );
            }

            const {
                accessToken,
                refreshToken,
            } =
                await generateAccessAndRefreshToken(
                    user._id
                );

            const cookieOptions = {
                httpOnly: true,
                secure:
                    process.env.NODE_ENV ===
                    "production",
                sameSite:
                    process.env.NODE_ENV ===
                    "production"
                        ? "none"
                        : "lax",
            };

            return res
                .status(200)
                .cookie(
                    "accessToken",
                    accessToken,
                    cookieOptions
                )
                .cookie(
                    "refreshToken",
                    refreshToken,
                    cookieOptions
                )
                .json(
                    new ApiResponse(
                        200,
                        {
                            accessToken,
                            refreshToken,
                        },
                        "Access token refreshed"
                    )
                );
        } catch (error) {
            // console.log(error);
            throw new ApiError(
                401,
                "Invalid refresh token"
            );
        }
    }
);
export { loginController, logoutController, signupController,refreshAccessTokenController };
