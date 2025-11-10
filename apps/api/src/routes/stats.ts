import { Router } from "express";
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
const router = Router();

router.get("/", async (req, res) => {
  const totals = await prisma.invoice.aggregate({
    _sum: { invoiceTotal: true },
    _count: { id: true }
  });
  const avg = (totals._sum.invoiceTotal ?? 0) / (totals._count._all ?? 1);
  const docs = await prisma.file.count();
  res.json({
    totalSpendYTD: totals._sum.invoiceTotal ?? 0,
    totalInvoicesProcessed: totals._count._all ?? 0,
    documentsUploaded: docs,
    averageInvoiceValue: avg
  });
});

export default router;
