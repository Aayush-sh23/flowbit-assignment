import { Router } from "express";
import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
const router = Router();

router.get("/", async (req, res) => {
  const q = String(req.query.q || "");
  const page = Number(req.query.page || 1);
  const pageSize = Number(req.query.pageSize || 25);
  const where: any = {};
  if (q) {
    where.OR = [
      { invoiceNumber: { contains: q, mode: "insensitive" } },
      { vendor: { name: { contains: q, mode: "insensitive" } } }
    ];
  }

  const invoices = await prisma.invoice.findMany({
    where,
    include: { vendor: true, customer: true },
    orderBy: { invoiceDate: "desc" },
    skip: (page-1)*pageSize,
    take: pageSize
  });

  const total = await prisma.invoice.count({ where });

  res.json({ data: invoices, total });
});

export default router;
