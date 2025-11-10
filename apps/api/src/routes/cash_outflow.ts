import { Router } from "express";
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
const router = Router();

// returns grouped expected cash outflow by due date ranges (0-7, 8-30, 31-60, 60+)
// assumes payment.dueDate exists; here we approximate using invoiceDate + netDays if payment table used
router.get("/", async (req, res) => {
  const now = new Date();
  const ranges = [
    { key: "0-7", from: 0, to: 7 },
    { key: "8-30", from: 8, to: 30 },
    { key: "31-60", from: 31, to: 60 },
    { key: "60+", from: 61, to: 3650 }
  ];
  const out = {};
  for (const r of ranges) out[r.key] = 0;

  // naive: use invoice.invoiceDate and sum into buckets by days since invoiceDate
  const invoices = await prisma.invoice.findMany({ select: { id: true, invoiceDate: true, invoiceTotal: true } });
  for (const inv of invoices) {
    if (!inv.invoiceDate) continue;
    const days = Math.floor((new Date(inv.invoiceDate).getTime() - now.getTime()) / (1000*60*60*24));
    // treat days negative (past due) as 0
    const dd = Math.max(0, Math.abs(days));
    if (dd <= 7) out["0-7"] += inv.invoiceTotal;
    else if (dd <= 30) out["8-30"] += inv.invoiceTotal;
    else if (dd <= 60) out["31-60"] += inv.invoiceTotal;
    else out["60+"] += inv.invoiceTotal;
  }

  const result = Object.keys(out).map(k => ({ range: k, total: out[k] }));
  res.json(result);
});

export default router;
