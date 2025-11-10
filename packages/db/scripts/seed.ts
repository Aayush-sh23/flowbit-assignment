import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";

const prisma = new PrismaClient();

// Simple category inference based on description/line items
function inferCategory(invoice) {
  try {
    const items = invoice.extractedData?.llmData?.lineItems?.value?.items?.value || [];
    if (!items.length) return "Operations";
    const desc = (items[0].description?.value || "").toLowerCase();
    if (desc.includes("marketing") || desc.includes("ad")) return "Marketing";
    if (desc.includes("facility") || desc.includes("rent")) return "Facilities";
    return "Operations";
  } catch (e) {
    return "Operations";
  }
}

async function main() {
  const jsonPath = path.join(__dirname, "../../../data/Analytics_Test_Data_anonymized.json");
  if (!fs.existsSync(jsonPath)) {
    console.error("Anonymized JSON not found at", jsonPath);
    process.exit(1);
  }
  const raw = fs.readFileSync(jsonPath, "utf-8");
  const docs = JSON.parse(raw);

  for (const doc of docs) {
    const ld = doc.extractedData?.llmData || doc;
    const vendorName = ld.vendor?.value?.vendorName?.value || "Unknown Vendor";
    const vendor = await prisma.vendor.upsert({
      where: { name: vendorName },
      update: {},
      create: { name: vendorName, address: ld.vendor?.value?.vendorAddress?.value || null }
    });

    const invoiceNumber = ld.invoice?.value?.invoiceId?.value || doc._id || "inv-"+Math.random().toString(36).slice(2,8);
    const invoiceDate = ld.invoice?.value?.invoiceDate?.value ? new Date(ld.invoice.value.invoiceDate.value) : null;
    const subtotal = ld.summary?.value?.subTotal?.value ?? null;
    const totalTax = ld.summary?.value?.totalTax?.value ?? null;
    const invoiceTotal = ld.summary?.value?.invoiceTotal?.value ?? 0;
    const currency = ld.summary?.value?.currencySymbol?.value ?? "EUR";
    const category = inferCategory(doc);

    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber,
        invoiceDate,
        vendorId: vendor.id,
        invoiceTotal: Number(invoiceTotal),
        subTotal: subtotal ? Number(subtotal) : undefined,
        totalTax: totalTax ? Number(totalTax) : undefined,
        currency,
        // store category in a JSON column (or use a dedicated field in schema -> for now store in status)
        status: category
      }
    });

    // minimal: create a file record
    await prisma.file.create({
      data: {
        invoiceId: invoice.id,
        path: doc.filePath || doc._id || "unknown",
        fileType: doc.fileType || "json"
      }
    });
  }

  console.log("Seeding complete (anonymized data)");
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
