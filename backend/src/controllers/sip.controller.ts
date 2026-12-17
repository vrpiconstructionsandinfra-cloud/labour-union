import { Request, Response } from "express";
import * as sipService from "../services/sip.service";

export const getSipPlan = async (_req: Request, res: Response) => {
  try {
    const plan = await sipService.getOrCreateDefaultSipPlan();
    res.json({ success: true, data: plan });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || "Failed to fetch SIP plan" });
  }
};

export const updateSipPlan = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    if (!user?.id) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }
    const updated = await sipService.updateSipPlan(user.id, req.body);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message || "Failed to update SIP plan" });
  }
};

export const getMySip = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    if (!user?.id) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }
    const data = await sipService.getWorkerSipSummary(user.id);
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || "Failed to fetch SIP summary" });
  }
};

export const paySipInstallment = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    if (!user?.id) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }
    const targetWorkerId =
      user.role === "WORKER"
        ? user.id
        : Number(req.body.workerId || user.id);
    const data = await sipService.recordSipPayment(targetWorkerId, req.body);
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message || "Failed to process SIP payment" });
  }
};

export const requestWithdrawal = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    if (!user?.id) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }
    const result = await sipService.requestSipWithdrawal(
      user.id,
      req.body?.remarks
    );
    res.json({ success: true, data: result });
  } catch (err: any) {
    res
      .status(400)
      .json({ success: false, message: err.message || "Failed to request SIP withdrawal" });
  }
};

export const getAllSips = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    if (!user?.id) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }
    const data = await sipService.getAllSipData({
      id: user.id,
      role: user.role,
    });
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || "Failed to fetch SIP records" });
  }
};

export const reviewWithdrawal = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    if (!user?.id) {
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }
    const withdrawalId = Number(req.params.id);
    const { status, remarks } = req.body;
    const result = await sipService.reviewSipWithdrawal(
      withdrawalId,
      user.id,
      status,
      remarks
    );
    res.json({ success: true, data: result });
  } catch (err: any) {
    res
      .status(400)
      .json({ success: false, message: err.message || "Failed to update withdrawal request" });
  }
};
