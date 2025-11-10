import { Router } from "express";
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
const router = Router();

router.get("/", async (req, res) => {
  const top = await prisma.invoice.groupBy({
    by: ["vendorId"],
    _sum: { invoiceTotal: true },
    _count: { _all: true },
    orderBy: { _sum: { invoiceTotal: "desc" } },
    take: 10
  });
  // attach vendor details
  const result = [];
  for (const r of top) {
    const vendor = await prisma.vendor.findUnique({ where: { id: r.vendorId } });
    result.push({ vendor: vendor?.name || "Unknown", vendorId: r.vendorId, totalSpend: r._sum.invoiceTotal ?? 0, invoiceCount: r._count._all ?? 0 });
  }
  res.json(result);
});

export default router;
