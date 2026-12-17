import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware";
import { authorize } from "../middleware/role.middleware";
import {
  getSipPlan,
  updateSipPlan,
  getMySip,
  paySipInstallment,
  requestWithdrawal,
  getAllSips,
  reviewWithdrawal,
} from "../controllers/sip.controller";

const router = Router();

router.use(authenticate);

// Plan config (readable by all authenticated roles, editable only by Super Admin)
router.get("/plan", getSipPlan);
router.put("/plan", authorize("SUPER_AGENT"), updateSipPlan);

// Worker SIP portal
router.get("/my", getMySip);
router.post("/pay", authorize("WORKER", "AGENT", "ADMIN", "SUPER_AGENT"), paySipInstallment);
router.post("/withdraw", authorize("WORKER"), requestWithdrawal);

// Management & commission tracking
router.get("/all", authorize("SUPER_AGENT", "ADMIN", "AGENT"), getAllSips);
router.patch("/withdraw/:id", authorize("SUPER_AGENT"), reviewWithdrawal);

export default router;

