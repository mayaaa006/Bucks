import express from "express";
import router from "./routers/auth.js";
import groupsRouter from "./routers/groups.js";
import expensesRouter from "./routers/expenses.js";
import balancesRouter from "./routers/balances.js";
import settlementRouter from "./routers/settlements.js";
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
app.use("/api/groups", groupsRouter);
app.use("/api", expensesRouter);
app.use("/api", balancesRouter);
app.use("/api", settlementRouter);

app.listen(PORT, () => {
  console.log("port running on 5000");
});
