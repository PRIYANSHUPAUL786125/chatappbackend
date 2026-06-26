import cloudinary from "../config/cloudinary.js";
import fs from "fs/promises";

export const uploadOnCloudinary = async (filePath) => {
    try {
        if (!filePath) {
            return null;
        }
        const result = await cloudinary.uploader.upload(filePath, {
            folder: "avatar",
        });
        await fs.unlink(filePath);
        return {
            url: result.secure_url,
            public_id: result.public_id,
        };
    } catch (error) {
        console.log("Cloudinary upload error:", error);

        return null;
    }
};
