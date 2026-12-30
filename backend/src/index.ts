import "dotenv/config";
import express from "express";
import cors from "cors";
import morgan from "morgan";
import authRoutes from "./routes/v1/authRoutes";
import { errorHandler } from "./middleware/errorHandler";
import { sendSuccess } from "./utils/errors";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(morgan("dev"));
app.use(express.json());

app.get("/api/v1/healthCheck", (_req, res) => {
  sendSuccess(res, 200, { status: "ok" }, "Server is running");
});

app.use("/api/v1", authRoutes);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
