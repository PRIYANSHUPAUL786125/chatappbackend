import mongoose from "mongoose";
async function connectDB() {
    try {
        const url = process.env.MONGODB_URI;
        const connection = await mongoose.connect(url);
        console.log(`MongoDB Connected: ${connection.connection.host}`);
    } catch (err) {
        console.log("error", err);
        process.exit(1);
    }
}
export default connectDB;
