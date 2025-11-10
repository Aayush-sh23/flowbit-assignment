import { Router } from "express";
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
const router = Router();

router.get("/", async (req, res) => {
  // Using status field as category (seed stores inferred category in status)
  const rows = await prisma.invoice.groupBy({
    by: ["status"],
    _sum: { invoiceTotal: true }
  });
  const out = rows.map(r => ({ category: r.status || 'Uncategorized', totalSpend: r._sum.invoiceTotal ?? 0 }));
  res.json(out);
});

export default router;
