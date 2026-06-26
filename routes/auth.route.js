import express from "express";
import { upload } from "../middlewares/multer.middleware.js";
const router = express.Router();
import {
    loginController,
    logoutController,
    signupController,
    refreshAccessTokenController
} from "../controllers/auth.controllers.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
router.post("/sign-up",upload.single("avatar"),signupController);
router.post("/login", loginController);
router.post("/logout",verifyJWT, logoutController);
router.post("/refreshToken",refreshAccessTokenController);
router.get("/isloggedin",verifyJWT,(req,res)=>{
    res.send("<h1>jwt is working</h1>")
})

export default router;
