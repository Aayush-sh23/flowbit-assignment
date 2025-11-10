import { Router } from "express";
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
const router = Router();

// returns last 12 months invoice count and sum
router.get("/", async (req, res) => {
  const now = new Date();
  const months = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const start = new Date(d.getFullYear(), d.getMonth(), 1);
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 1);
    months.push({ start, end, label: d.toISOString().slice(0,7) });
  }

  const results = [];
  for (const m of months) {
    const count = await prisma.invoice.count({ where: { invoiceDate: { gte: m.start, lt: m.end }}});
    const sumAgg = await prisma.invoice.aggregate({
      _sum: { invoiceTotal: true },
      where: { invoiceDate: { gte: m.start, lt: m.end } }
    });
    results.push({ month: m.label, invoiceCount: count, totalSpend: sumAgg._sum.invoiceTotal ?? 0 });
  }

  res.json(results);
});

export default router;
