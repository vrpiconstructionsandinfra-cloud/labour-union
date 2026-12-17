import { Router } from "express";

import authRoutes from "./auth.routes";
import siteRoutes from "./site.routes";
import attendanceRoutes from "./attendance.routes";
import leaveRoutes from "./leave.routes";
import paymentRoutes from "./payment.routes";
import walletRoutes from "./wallet.routes";
import dashboardRoutes from "./dashboard.routes";
import insuranceRoutes from "./insurance.routes";
import supportRoutes from "./support.routes";
import userRoutes from "./user.routes";
import agentRoutes from "./agent.routes";
import siteAssignmentRoutes from "./siteAssignment.routes";
import payrollRoutes from "./payroll.routes";
import notificationRoutes from "./notification.routes";
import reportRoutes from "./report.routes";
import enquiryRoutes from "./enquiry.routes";
import sitePaymentRoutes from "./sitePayment.routes";
import settingsRoutes from "./settings.routes";
import incentiveRoutes from "./incentive.routes";
import adminRoutes from "./admin.routes";
import sipRoutes from "./sip.routes";
import {
  createRazorpayOrder,
  verifyRazorpayPayment,
} from "../controllers/payment.controller";

const router = Router();

// ─── Direct Razorpay Standard Checkout Endpoints ──────────
router.post("/create-order", createRazorpayOrder);
router.post("/verify-payment", verifyRazorpayPayment);

router.use("/auth", authRoutes);
router.use("/sites", siteRoutes);
router.use("/attendance", attendanceRoutes);
router.use("/leave", leaveRoutes);
router.use("/wallet", walletRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/payments", paymentRoutes);
router.use("/payment", paymentRoutes);
router.use("/site-payments", sitePaymentRoutes);
router.use("/site-payment", sitePaymentRoutes);
router.use("/insurance", insuranceRoutes);
router.use("/support", supportRoutes);
router.use("/users", userRoutes);
router.use("/agents", agentRoutes);
router.use("/site-assignment", siteAssignmentRoutes);
router.use("/payroll", payrollRoutes);
router.use("/notifications", notificationRoutes);
router.use("/reports", reportRoutes);
router.use("/enquiries", enquiryRoutes);
router.use("/settings", settingsRoutes);
router.use("/incentives", incentiveRoutes);
router.use("/admins", adminRoutes);
router.use("/sip", sipRoutes);

export default router;