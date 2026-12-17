import prisma from "../config/prisma";

const AGENT_COMMISSION_PER_UNIT = 100;
const SUPER_AGENT_COMMISSION_UNDER_AGENT = 50;
const DIRECT_SUPER_AGENT_COMMISSION = 100;
const DIRECT_SUPER_ADMIN_COMMISSION = 50;

const addMonths = (date: Date, months: number): Date => {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
};

const formatBillingMonth = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
};

export const getOrCreateDefaultSipPlan = async () => {
  let plan = await prisma.sipPlan.findFirst({
    where: { isActive: true },
    orderBy: { id: "asc" },
  });

  if (!plan) {
    plan = await prisma.sipPlan.create({
      data: {
        name: "Worker Welfare SIP Plan",
        monthlyAmount: 1000,
        tenureMonths: 60,
        interestPercent: 10,
        isActive: true,
      },
    });
  }

  return plan;
};

export const updateSipPlan = async (
  updatedById: number,
  payload: {
    name?: string;
    monthlyAmount?: number;
    tenureMonths?: number;
    interestPercent: number;
    applyToExisting?: boolean;
  }
) => {
  const plan = await getOrCreateDefaultSipPlan();
  const interestPercent = Number(payload.interestPercent);
  const monthlyAmount =
    payload.monthlyAmount !== undefined
      ? Number(payload.monthlyAmount)
      : plan.monthlyAmount;
  const tenureMonths =
    payload.tenureMonths !== undefined
      ? Number(payload.tenureMonths)
      : plan.tenureMonths;

  if (isNaN(interestPercent) || interestPercent < 0 || interestPercent > 100) {
    throw new Error("Interest percentage must be between 0 and 100.");
  }
  if (isNaN(monthlyAmount) || monthlyAmount <= 0) {
    throw new Error("Monthly amount must be greater than 0.");
  }
  if (isNaN(tenureMonths) || tenureMonths < 1) {
    throw new Error("Tenure months must be at least 1.");
  }

  const updated = await prisma.sipPlan.update({
    where: { id: plan.id },
    data: {
      name: payload.name?.trim() || plan.name,
      monthlyAmount,
      tenureMonths,
      interestPercent,
      updatedById,
    },
  });

  if (payload.applyToExisting !== false) {
    await prisma.sipEnrollment.updateMany({
      where: {
        planId: plan.id,
        status: { in: ["ACTIVE", "MATURED"] },
      },
      data: {
        interestPercent,
      },
    });
  }

  return updated;
};

const buildEnrollmentSummary = (enrollment: any, plan: any) => {
  const monthlyAmount = enrollment?.monthlyAmount ?? plan.monthlyAmount;
  const tenureMonths = enrollment?.tenureMonths ?? plan.tenureMonths;
  const interestPercent = enrollment?.interestPercent ?? plan.interestPercent;
  const totalDeposited = enrollment?.totalDeposited ?? 0;
  const carryForwardDue = enrollment?.carryForwardDue ?? 0;
  const paidMonths = enrollment?.paidMonths ?? 0;

  const accruedInterest =
    Math.round(totalDeposited * (interestPercent / 100) * 100) / 100;
  const currentTotalValue = totalDeposited + accruedInterest;

  const projectedPrincipal = monthlyAmount * tenureMonths;
  const projectedInterest =
    Math.round(projectedPrincipal * (interestPercent / 100) * 100) / 100;
  const projectedMaturityTotal = projectedPrincipal + projectedInterest;

  const now = new Date();
  const lockUntil = enrollment?.lockUntilDate
    ? new Date(enrollment.lockUntilDate)
    : addMonths(now, tenureMonths);
  const canWithdraw =
    Boolean(enrollment) &&
    paidMonths >= tenureMonths &&
    now >= lockUntil &&
    enrollment.status !== "WITHDRAWN" &&
    enrollment.status !== "WITHDRAWAL_REQUESTED";

  return {
    plan,
    enrollment: enrollment || null,
    summary: {
      monthlyAmount,
      tenureMonths,
      interestPercent,
      totalDeposited,
      carryForwardDue,
      nextDueAmount: monthlyAmount + carryForwardDue,
      paidMonths,
      remainingMonths: Math.max(0, tenureMonths - paidMonths),
      accruedInterest,
      currentTotalValue,
      projectedPrincipal,
      projectedInterest,
      projectedMaturityTotal,
      canWithdraw,
      isLocked: enrollment ? now < lockUntil || paidMonths < tenureMonths : true,
      lockUntilDate: enrollment?.lockUntilDate || null,
      maturityDate: enrollment?.maturityDate || null,
    },
  };
};

export const getWorkerSipSummary = async (workerId: number) => {
  const plan = await getOrCreateDefaultSipPlan();
  const enrollment = await prisma.sipEnrollment.findUnique({
    where: { workerId },
    include: {
      installments: { orderBy: { createdAt: "desc" } },
      withdrawals: { orderBy: { createdAt: "desc" } },
      worker: {
        select: { id: true, name: true, employeeCode: true, phone: true },
      },
    },
  });

  return buildEnrollmentSummary(enrollment, plan);
};

const creditWalletInTx = async (
  tx: any,
  recipientId: number,
  amount: number,
  description: string,
  installmentId: number,
  workerId: number,
  recipientRole: string,
  units: number
) => {
  if (!recipientId || amount <= 0) return;

  const wallet = await tx.wallet.upsert({
    where: { userId: recipientId },
    update: { balance: { increment: amount } },
    create: { userId: recipientId, balance: amount },
  });

  await tx.walletTransaction.create({
    data: {
      walletId: wallet.id,
      amount,
      type: "CREDIT",
      description,
    },
  });

  await tx.sipCommission.create({
    data: {
      installmentId,
      workerId,
      recipientId,
      recipientRole,
      amount,
      units,
      status: "CREDITED",
    },
  });
};

export const recordSipPayment = async (
  workerId: number,
  payload: {
    amountPaid: number;
    paymentType?:
      | "MONTHLY"
      | "CATCHUP"
      | "LUMP_SUM_1Y"
      | "LUMP_SUM_2Y"
      | "LUMP_SUM_60M"
      | "CONTINUATION";
    paymentMethod?: string;
    razorpayPaymentId?: string;
    razorpayOrderId?: string;
    remarks?: string;
  }
) => {
  const amountPaid = Number(payload.amountPaid);
  if (isNaN(amountPaid) || amountPaid <= 0) {
    throw new Error("Payment amount must be greater than 0.");
  }

  const plan = await getOrCreateDefaultSipPlan();

  return prisma.$transaction(async (tx) => {
    const worker = await tx.user.findUnique({
      where: { id: workerId },
      select: {
        id: true,
        name: true,
        employeeCode: true,
        assignedAgentId: true,
        assignedAdminId: true,
        assignedAgent: {
          select: { id: true, name: true, assignedAdminId: true },
        },
      },
    });

    if (!worker) {
      throw new Error("Worker not found.");
    }

    const now = new Date();
    let enrollment = await tx.sipEnrollment.findUnique({
      where: { workerId },
    });

    if (!enrollment) {
      const maturityDate = addMonths(now, plan.tenureMonths);
      enrollment = await tx.sipEnrollment.create({
        data: {
          workerId,
          planId: plan.id,
          monthlyAmount: plan.monthlyAmount,
          tenureMonths: plan.tenureMonths,
          interestPercent: plan.interestPercent,
          totalDeposited: 0,
          carryForwardDue: 0,
          paidMonths: 0,
          commissionedMonths: 0,
          startDate: now,
          maturityDate,
          lockUntilDate: maturityDate,
          status: "ACTIVE",
        },
      });
    }

    const monthlyAmount = enrollment.monthlyAmount;
    const paymentType =
      payload.paymentType ||
      (enrollment.paidMonths >= enrollment.tenureMonths
        ? "CONTINUATION"
        : enrollment.carryForwardDue > 0
        ? "CATCHUP"
        : "MONTHLY");

    let newCarryForwardDue = enrollment.carryForwardDue;
    let newLockUntil = new Date(enrollment.lockUntilDate);
    let monthsCovered = Math.max(1, Math.round(amountPaid / monthlyAmount));

    if (
      paymentType === "LUMP_SUM_1Y" ||
      paymentType === "LUMP_SUM_2Y" ||
      paymentType === "LUMP_SUM_60M"
    ) {
      const presetMonths =
        paymentType === "LUMP_SUM_1Y"
          ? 12
          : paymentType === "LUMP_SUM_2Y"
          ? 24
          : enrollment.tenureMonths;
      monthsCovered = presetMonths;
      const expectedTotal = presetMonths * monthlyAmount + enrollment.carryForwardDue;
      newCarryForwardDue = Math.max(0, expectedTotal - amountPaid);

      // Lock for the prepaid duration (and at least until full 60-month maturity)
      const prepaidLock = addMonths(now, presetMonths);
      const maturityLock = new Date(enrollment.maturityDate);
      newLockUntil = prepaidLock > maturityLock ? prepaidLock : maturityLock;
      if (newLockUntil < new Date(enrollment.lockUntilDate)) {
        newLockUntil = new Date(enrollment.lockUntilDate);
      }
    } else {
      // Regular monthly, partial underpayment, catch-up, or post-60m continuation
      const expectedForCycle = monthlyAmount + enrollment.carryForwardDue;
      newCarryForwardDue = Math.max(0, expectedForCycle - amountPaid);
      monthsCovered = Math.max(1, Math.floor(amountPaid / monthlyAmount));
    }

    const newTotalDeposited = enrollment.totalDeposited + amountPaid;
    const newPaidMonths = Math.floor(newTotalDeposited / monthlyAmount);

    const installment = await tx.sipInstallment.create({
      data: {
        enrollmentId: enrollment.id,
        workerId,
        amountPaid,
        paymentType,
        monthsCovered,
        billingMonth: formatBillingMonth(now),
        paymentMethod: payload.paymentMethod || "RAZORPAY",
        razorpayPaymentId: payload.razorpayPaymentId || null,
        razorpayOrderId: payload.razorpayOrderId || null,
        status: "PAID",
        remarks:
          payload.remarks ||
          `${paymentType.replace(/_/g, " ")} payment of ₹${amountPaid}`,
      },
    });

    // Credit commissions per completed ₹1,000 unit
    const totalCompletedUnits = Math.floor(newTotalDeposited / monthlyAmount);
    const newUnits = Math.max(
      0,
      totalCompletedUnits - enrollment.commissionedMonths
    );

    if (newUnits > 0) {
      const workerLabel = `${worker.name} (${worker.employeeCode || worker.id})`;
      if (worker.assignedAgentId) {
        // Case A: Worker under Field Agent -> Agent ₹100, Super Agent ₹50
        await creditWalletInTx(
          tx,
          worker.assignedAgentId,
          AGENT_COMMISSION_PER_UNIT * newUnits,
          `SIP Commission (${newUnits} mo) for ${workerLabel}`,
          installment.id,
          workerId,
          "AGENT",
          newUnits
        );

        const superAgentId =
          worker.assignedAgent?.assignedAdminId || worker.assignedAdminId;
        if (superAgentId) {
          await creditWalletInTx(
            tx,
            superAgentId,
            SUPER_AGENT_COMMISSION_UNDER_AGENT * newUnits,
            `SIP Super Agent Override (${newUnits} mo) for ${workerLabel}`,
            installment.id,
            workerId,
            "ADMIN",
            newUnits
          );
        }
      } else {
        // Case B: Worker directly under Super Agent -> Super Agent ₹100, Super Admin ₹50
        let superAgentId = worker.assignedAdminId;
        if (!superAgentId) {
          const fallbackAdmin = await tx.user.findFirst({
            where: { role: "ADMIN", status: "ACTIVE" },
            select: { id: true },
          });
          superAgentId = fallbackAdmin?.id || null;
        }
        if (superAgentId) {
          await creditWalletInTx(
            tx,
            superAgentId,
            DIRECT_SUPER_AGENT_COMMISSION * newUnits,
            `Direct SIP Commission (${newUnits} mo) for ${workerLabel}`,
            installment.id,
            workerId,
            "ADMIN",
            newUnits
          );
        }

        const superAdmin = await tx.user.findFirst({
          where: { role: "SUPER_AGENT", status: "ACTIVE" },
          select: { id: true },
        });
        if (superAdmin) {
          await creditWalletInTx(
            tx,
            superAdmin.id,
            DIRECT_SUPER_ADMIN_COMMISSION * newUnits,
            `Direct SIP Super Admin Fee (${newUnits} mo) for ${workerLabel}`,
            installment.id,
            workerId,
            "SUPER_AGENT",
            newUnits
          );
        }
      }
    }

    const updatedStatus =
      enrollment.status === "WITHDRAWN"
        ? "WITHDRAWN"
        : newPaidMonths >= enrollment.tenureMonths
        ? "MATURED"
        : "ACTIVE";

    const updatedEnrollment = await tx.sipEnrollment.update({
      where: { id: enrollment.id },
      data: {
        totalDeposited: newTotalDeposited,
        carryForwardDue: newCarryForwardDue,
        paidMonths: newPaidMonths,
        commissionedMonths: enrollment.commissionedMonths + newUnits,
        lastBilledMonth: formatBillingMonth(now),
        lockUntilDate: newLockUntil,
        status: updatedStatus,
      },
      include: {
        installments: { orderBy: { createdAt: "desc" } },
        withdrawals: { orderBy: { createdAt: "desc" } },
      },
    });

    return buildEnrollmentSummary(updatedEnrollment, plan);
  });
};

export const requestSipWithdrawal = async (workerId: number, remarks?: string) => {
  const enrollment = await prisma.sipEnrollment.findUnique({
    where: { workerId },
    include: { withdrawals: true },
  });

  if (!enrollment) {
    throw new Error("You are not enrolled in an active SIP plan.");
  }

  const now = new Date();
  if (enrollment.paidMonths < enrollment.tenureMonths) {
    throw new Error(
      `Withdrawal is only allowed after completing ${enrollment.tenureMonths} months (completed: ${enrollment.paidMonths} months).`
    );
  }

  if (now < new Date(enrollment.lockUntilDate)) {
    throw new Error(
      `Your SIP is locked until ${new Date(enrollment.lockUntilDate).toLocaleDateString("en-IN")}.`
    );
  }

  const hasPending = enrollment.withdrawals.some((w) => w.status === "PENDING");
  if (hasPending) {
    throw new Error("A withdrawal request is already pending approval.");
  }

  const principalAmount = enrollment.totalDeposited;
  const interestAmount =
    Math.round(principalAmount * (enrollment.interestPercent / 100) * 100) /
    100;
  const totalPayout = principalAmount + interestAmount;

  return prisma.$transaction(async (tx) => {
    const req = await tx.sipWithdrawalRequest.create({
      data: {
        enrollmentId: enrollment.id,
        workerId,
        principalAmount,
        interestAmount,
        totalPayout,
        status: "PENDING",
        remarks: remarks?.trim() || "Maturity withdrawal request",
      },
    });

    await tx.sipEnrollment.update({
      where: { id: enrollment.id },
      data: { status: "WITHDRAWAL_REQUESTED" },
    });

    return req;
  });
};

export const getAllSipData = async (requestingUser: {
  id: number;
  role: string;
}) => {
  const plan = await getOrCreateDefaultSipPlan();

  let workerWhere: any = {};
  if (requestingUser.role === "AGENT") {
    workerWhere = { assignedAgentId: requestingUser.id };
  } else if (requestingUser.role === "ADMIN") {
    const myAgents = await prisma.user.findMany({
      where: { assignedAdminId: requestingUser.id, role: "AGENT" },
      select: { id: true },
    });
    const agentIds = myAgents.map((a) => a.id);
    workerWhere = {
      OR: [
        { assignedAdminId: requestingUser.id },
        { assignedAgentId: { in: agentIds } },
      ],
    };
  }

  const enrollments = await prisma.sipEnrollment.findMany({
    where: Object.keys(workerWhere).length ? { worker: workerWhere } : undefined,
    include: {
      worker: {
        select: {
          id: true,
          name: true,
          employeeCode: true,
          phone: true,
          assignedAgent: { select: { id: true, name: true } },
        },
      },
      installments: { orderBy: { createdAt: "desc" }, take: 5 },
    },
    orderBy: { updatedAt: "desc" },
  });

  const withdrawals =
    requestingUser.role === "SUPER_AGENT"
      ? await prisma.sipWithdrawalRequest.findMany({
          include: {
            worker: {
              select: { id: true, name: true, employeeCode: true, phone: true },
            },
          },
          orderBy: { createdAt: "desc" },
        })
      : [];

  const myCommissions = await prisma.sipCommission.findMany({
    where:
      requestingUser.role === "SUPER_AGENT"
        ? undefined
        : { recipientId: requestingUser.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const totalCommissionEarned = myCommissions.reduce(
    (sum, c) => sum + c.amount,
    0
  );

  return {
    plan,
    enrollments: enrollments.map((e) => ({
      ...e,
      accruedInterest:
        Math.round(e.totalDeposited * (e.interestPercent / 100) * 100) / 100,
    })),
    withdrawals,
    commissions: myCommissions,
    totalCommissionEarned,
  };
};

export const reviewSipWithdrawal = async (
  withdrawalId: number,
  reviewerId: number,
  status: "APPROVED" | "PAID" | "REJECTED",
  remarks?: string
) => {
  const existing = await prisma.sipWithdrawalRequest.findUnique({
    where: { id: withdrawalId },
  });
  if (!existing) {
    throw new Error("Withdrawal request not found.");
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.sipWithdrawalRequest.update({
      where: { id: withdrawalId },
      data: {
        status,
        reviewedById: reviewerId,
        remarks: remarks?.trim() || existing.remarks,
      },
    });

    if (status === "PAID") {
      await tx.sipEnrollment.update({
        where: { id: existing.enrollmentId },
        data: { status: "WITHDRAWN" },
      });
    } else if (status === "REJECTED") {
      await tx.sipEnrollment.update({
        where: { id: existing.enrollmentId },
        data: { status: "MATURED" },
      });
    }

    return updated;
  });
};

