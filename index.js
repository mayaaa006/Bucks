import express from "express";
import router from "./routers/auth.js";
import cookieParser from "cookie-parser";
import cors from "cors";
//app
const app = express();
const PORT = 5000;
app.use(express.json());
app.use(cookieParser());
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  }),
);
app.get("/", (req, res) => {
  res.send("ok");
});

app.use("/api/auth", router);

app.listen(PORT, () => {
  console.log("port running on 5000");
});
