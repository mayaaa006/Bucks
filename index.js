import express from "express";
import router from "./routers/auth.js";
import cookieParser from "cookie-parser";
//app
const app = express();
const PORT = 3000;
app.use(express.json());
app.use(cookieParser());

app.get("/", (req, res) => {
  res.send("ok");
});

app.use("/api/auth", router);

app.listen(PORT, () => {
  console.log("port running on 3000");
});
