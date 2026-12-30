import { Router } from "express";
import { authJwt } from "../../middleware/authJwt";
import {
  registerSchema,
  loginSchema,
  updateMeSchema,
} from "../../validators/authValidator";
import * as authService from "../../services/authService";
import { sendSuccess } from "../../utils/errors";

const router = Router();

router.post("/register", async (req, res, next) => {
  try {
    const parsed = registerSchema.parse(req.body);
    const result = await authService.registerUser(parsed);
    sendSuccess(res, 201, result, "User registered successfully");
  } catch (err) {
    next(err);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const parsed = loginSchema.parse(req.body);
    const result = await authService.loginUser(parsed);
    sendSuccess(res, 200, result, "Login successful");
  } catch (err) {
    next(err);
  }
});

router.post("/logout", authJwt, async (req, res, next) => {
  try {
    await authService.logoutUser(req.user!.jti, req.user!.exp);
    sendSuccess(res, 200, {}, "Logged out successfully");
  } catch (err) {
    next(err);
  }
});

router.get("/me", authJwt, async (req, res, next) => {
  try {
    const user = await authService.getProfile(req.user!.sub);
    sendSuccess(res, 200, { user });
  } catch (err) {
    next(err);
  }
});

router.patch("/me", authJwt, async (req, res, next) => {
  try {
    const parsed = updateMeSchema.parse(req.body);
    const user = await authService.updateProfile(req.user!.sub, parsed);
    sendSuccess(res, 200, { user }, "Profile updated");
  } catch (err) {
    next(err);
  }
});

export default router;
