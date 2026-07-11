import axios from "axios";

export const api = axios.create({
  // Change this to match the URL/port your Express server is running on
  baseURL: "http://localhost:5000",
  withCredentials: true, // This is mandatory for your httpOnly cookies to work
});
