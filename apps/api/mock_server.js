// mock_server.js
// Lightweight Express API that reads the anonymized JSON and provides the required endpoints
const fs = require("fs");
const path = require("path");
const express = require("express");
const cors = require("cors");

const DATA_PATH = path.join(__dirname, "../../data/Analytics_Test_Data_anonymized.json");
const PORT = process.env.PORT || 3001;

function loadData() {
  if (!fs.existsSync(DATA_PATH)) return [];
  const raw = fs.readFileSync(DATA_PATH, "utf8");
  try { return JSON.parse(raw); } catch(e) { console.error("JSON parse error", e); return []; }
}

// helper to extract invoice fields from the extractedData shape used in seed
function normalizeInvoice(doc) {
  const ld = (doc.extractedData && (doc.extractedData.llmData || doc.extractedData)) || doc;
  const vendor = (ld.vendor && ld.vendor.value && ld.vendor.value.vendorName && ld.vendor.value.vendorName.value) || ld.vendorName || "Unknown Vendor";
  const invoiceNumber = (ld.invoice && ld.invoice.value && ld.invoice.value.invoiceId && ld.invoice.value.invoiceId.value) || doc._id || "unknown";
  const invoiceDateRaw = ld.invoice && ld.invoice.value && ld.invoice.value.invoiceDate && ld.invoice.value.invoiceDate.value;
  const invoiceDate = invoiceDateRaw ? new Date(invoiceDateRaw) : null;
  const total = (ld.summary && ld.summary.value && (ld.summary.value.invoiceTotal && ld.summary.value.invoiceTotal.value)) || 0;
  const category = (ld.summary && ld.summary.value && ld.summary.value.category && ld.summary.value.category.value) || (ld.status || "Operations");
  return { id: doc._id || Math.random().toString(36).slice(2,8), vendor, invoiceNumber, invoiceDate, invoiceTotal: Number(total || 0), category, raw: doc };
}

function getAllInvoices() {
  const docs = loadData();
  return docs.map(normalizeInvoice);
}

const app = express();
app.use(cors());
app.use(express.json());

// /stats
app.get("/stats", (req, res) => {
  const invoices = getAllInvoices();
  const totalSpend = invoices.reduce((s,i) => s + (i.invoiceTotal||0), 0);
  const totalInvoices = invoices.length;
  const avg = totalInvoices ? totalSpend / totalInvoices : 0;
  const docsUploaded = invoices.length; // approximate
  res.json({ totalSpendYTD: totalSpend, totalInvoicesProcessed: totalInvoices, documentsUploaded: docsUploaded, averageInvoiceValue: avg });
});

// /invoices with pagination & search
app.get("/invoices", (req, res) => {
  const q = (req.query.q || "").toLowerCase();
  const page = Number(req.query.page || 1);
  const pageSize = Number(req.query.pageSize || 25);
  let invoices = getAllInvoices();
  if (q) {
    invoices = invoices.filter(i => (i.invoiceNumber && i.invoiceNumber.toLowerCase().includes(q)) || (i.vendor && i.vendor.toLowerCase().includes(q)));
  }
  const total = invoices.length;
  invoices = invoices.sort((a,b) => {
    if (!a.invoiceDate) return 1;
    if (!b.invoiceDate) return -1;
    return new Date(b.invoiceDate) - new Date(a.invoiceDate);
  }).slice((page-1)*pageSize, (page-1)*pageSize + pageSize);
  res.json({ data: invoices, total });
});

// /invoice-trends (last 12 months)
app.get("/invoice-trends", (req, res) => {
  const invoices = getAllInvoices().filter(i => i.invoiceDate);
  const now = new Date();
  const months = [];
  for (let i=11; i>=0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({ label: `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`, start: new Date(d.getFullYear(), d.getMonth(), 1), end: new Date(d.getFullYear(), d.getMonth()+1, 1) });
  }
  const out = months.map(m => {
    const filtered = invoices.filter(inv => inv.invoiceDate >= m.start && inv.invoiceDate < m.end);
    return { month: m.label, invoiceCount: filtered.length, totalSpend: filtered.reduce((s,i)=>s+(i.invoiceTotal||0),0) };
  });
  res.json(out);
});

// /vendors/top10
app.get("/vendors/top10", (req, res) => {
  const invoices = getAllInvoices();
  const map = {};
  invoices.forEach(i => {
    map[i.vendor] = (map[i.vendor]||0) + (i.invoiceTotal||0);
  });
  const arr = Object.keys(map).map(k => ({ vendor: k, totalSpend: map[k] }));
  arr.sort((a,b) => b.totalSpend - a.totalSpend);
  res.json(arr.slice(0,10));
});

// /category-spend
app.get("/category-spend", (req, res) => {
  const invoices = getAllInvoices();
  const map = {};
  invoices.forEach(i => {
    const c = i.category || "Uncategorized";
    map[c] = (map[c]||0) + (i.invoiceTotal||0);
  });
  const out = Object.keys(map).map(k => ({ category: k, totalSpend: map[k] }));
  res.json(out);
});

// /cash-outflow
app.get("/cash-outflow", (req, res) => {
  const invoices = getAllInvoices();
  const now = new Date();
  const buckets = { "0-7": 0, "8-30": 0, "31-60": 0, "60+": 0 };
  invoices.forEach(inv => {
    if (!inv.invoiceDate) return;
    // days since invoice (treat future as 0)
    const days = Math.max(0, Math.floor((now - new Date(inv.invoiceDate)) / (1000*60*60*24)));
    if (days <= 7) buckets["0-7"] += inv.invoiceTotal;
    else if (days <= 30) buckets["8-30"] += inv.invoiceTotal;
    else if (days <= 60) buckets["31-60"] += inv.invoiceTotal;
    else buckets["60+"] += inv.invoiceTotal;
  });
  res.json(Object.keys(buckets).map(k => ({ range: k, total: buckets[k] })));
});

// /chat-with-data - proxies to Vanna (default: local vanna at http://localhost:8000/generate)
app.post("/chat-with-data", async (req, res) => {
  const query = req.body.query;
  if (!query) return res.status(400).json({ error: "query required" });
  const vannaUrl = process.env.VANNA_API_BASE_URL || "http://localhost:8000/generate";
  try {
    const fetch = require("node-fetch");
    const r = await fetch(vannaUrl, { method: "POST", headers: { "Content-Type":"application/json" }, body: JSON.stringify({ query }) });
    const data = await r.json();
    return res.json(data);
  } catch (err) {
    console.error("vanna proxy error", err);
    return res.status(500).json({ error: "vanna proxy failed", details: err.message });
  }
});

app.listen(PORT, ()=> console.log("Mock API running on", PORT, "using", DATA_PATH));
