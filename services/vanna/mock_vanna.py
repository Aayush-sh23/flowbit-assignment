# mock_vanna.py
# Simple FastAPI Vanna mock that maps a few NL intents and computes results from the anonymized JSON.
from fastapi import FastAPI
from pydantic import BaseModel
import json, os, pathlib, re
from typing import Any, Dict

APP = FastAPI()
DATA_PATH = pathlib.Path(__file__).resolve().parents[1] / "data" / "Analytics_Test_Data_anonymized.json"
# if file not here, check top-level data dir
if not DATA_PATH.exists():
    DATA_PATH = pathlib.Path(__file__).resolve().parents[2] / "data" / "Analytics_Test_Data_anonymized.json"

def load_invoices():
    if not DATA_PATH.exists():
        return []
    docs = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    invoices = []
    for d in docs:
        ld = (d.get("extractedData") or {}).get("llmData") or d.get("extractedData") or d
        vendor = (ld.get("vendor", {}).get("value", {}).get("vendorName", {}).get("value")) or ld.get("vendorName") or "Unknown Vendor"
        invoiceNumber = (ld.get("invoice", {}).get("value", {}).get("invoiceId", {}).get("value")) or d.get("_id","")
        invoiceDate = None
        try:
            invoiceDate = ld.get("invoice", {}).get("value", {}).get("invoiceDate", {}).get("value")
        except:
            invoiceDate = None
        try:
            total = float(ld.get("summary", {}).get("value", {}).get("invoiceTotal", {}).get("value") or 0)
        except:
            total = 0.0
        invoices.append({ "vendor": vendor, "invoiceNumber": invoiceNumber, "invoiceDate": invoiceDate, "invoiceTotal": total, "raw": d })
    return invoices

class QueryIn(BaseModel):
    query: str

def simple_map(query: str):
    ql = query.lower()
    if "total spend" in ql and "last" in ql:
        m = re.search(r"last\\s+(\\d+)\\s+day", ql)
        days = int(m.group(1)) if m else 90
        # compute from invoices
        invoices = load_invoices()
        from datetime import datetime, timedelta
        cutoff = datetime.now() - timedelta(days=days)
        s = 0.0
        for inv in invoices:
            try:
                if inv["invoiceDate"] and datetime.fromisoformat(inv["invoiceDate"]) >= cutoff:
                    s += inv["invoiceTotal"]
            except:
                # skip parse errors
                pass
        return { "sql": f"-- mock SQL: SUM(invoice_total) WHERE invoice_date >= now()-interval '{days} days'", "results": { "total_spend": s } }
    if "top" in ql and "vendor" in ql:
        m = re.search(r"top\\s+(\\d+)", ql)
        n = int(m.group(1)) if m else 5
        invoices = load_invoices()
        agg = {}
        for inv in invoices:
            agg[inv["vendor"]] = agg.get(inv["vendor"],0) + (inv["invoiceTotal"] or 0)
        arr = sorted([{"vendor":k,"total":v} for k,v in agg.items()], key=lambda x: x["total"], reverse=True)[:n]
        return { "sql": f"-- mock SQL: TOP {n} vendors by SUM(invoice_total)", "results": arr }
    if "overdue" in ql:
        # treat invoices older than 30 days as overdue
        from datetime import datetime, timedelta
        cutoff = datetime.now() - timedelta(days=30)
        invoices = load_invoices()
        out = []
        for inv in invoices:
            try:
                if inv["invoiceDate"] and datetime.fromisoformat(inv["invoiceDate"]) < cutoff:
                    out.append(inv)
            except:
                pass
        return { "sql": "-- mock SQL: SELECT overdue invoices where invoice_date < now()-interval '30 days'", "results": out }
    return { "sql": None, "results": None, "explain": "Could not parse. Try: 'total spend last 90 days', 'top 5 vendors', 'overdue invoices'" }

@APP.post("/generate")
def generate(body: QueryIn):
    return simple_map(body.query)
