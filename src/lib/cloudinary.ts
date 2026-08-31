import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "bytlzaed",
  api_key: process.env.CLOUDINARY_API_KEY || "396174365848771",
  api_secret: process.env.CLOUDINARY_API_SECRET || "6ZmiMuayw4nvj3_-VEDMQO4IvvI",
  secure: true,
});

export default cloudinary;
