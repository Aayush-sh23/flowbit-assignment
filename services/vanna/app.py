from fastapi import FastAPI
from pydantic import BaseModel
import os, json
import psycopg2
from typing import Any, Dict, List, Optional
from urllib.parse import urlparse

app = FastAPI()

class QueryIn(BaseModel):
    query: str

def get_conn():
    db_url = os.environ.get("DATABASE_URL")
    if not db_url:
        return None
    # expects postgresql://user:pass@host:port/dbname
    return psycopg2.connect(db_url)

def run_sql(sql: str):
    conn = get_conn()
    if not conn:
        return {"error": "no DATABASE_URL configured, cannot execute SQL"}
    cur = conn.cursor()
    cur.execute(sql)
    cols = [desc[0] for desc in cur.description] if cur.description else []
    rows = cur.fetchall()
    cur.close()
    conn.close()
    return {"columns": cols, "rows": rows}

def simple_nl_to_sql(q: str) -> str:
    ql = q.lower().strip()
    # support a few patterns:
    if "total spend" in ql and "last" in ql:
        # extract days
        import re
        m = re.search(r"last\s+(\d+)\s+day", ql)
        days = int(m.group(1)) if m else 90
        return f"""SELECT SUM(invoice_total) AS total_spend FROM invoice WHERE invoice_date >= now() - interval '{days} days';"""
    if "top" in ql and "vendor" in ql:
        import re
        m = re.search(r"top\s+(\d+)", ql)
        n = int(m.group(1)) if m else 5
        return f"""SELECT v.name AS vendor, SUM(i.invoice_total) AS total_spend FROM invoice i JOIN vendor v ON v.id = i.vendor_id GROUP BY v.name ORDER BY total_spend DESC LIMIT {n};"""
    if "overdue invoices" in ql or "overdue" in ql:
        return """SELECT i.invoice_number, v.name as vendor, i.invoice_total, i.invoice_date FROM invoice i JOIN vendor v ON v.id = i.vendor_id WHERE i.invoice_date < now() - interval '30 days' ORDER BY i.invoice_date;"""
    # fallback: echo back - no SQL generated
    return ""

@app.post("/generate")
def generate(q: QueryIn):
    # Try to map NL -> SQL
    sql = simple_nl_to_sql(q.query)
    if not sql:
        return {"sql": None, "results": None, "explain": "Could not parse the query into SQL. Use clearer intents like 'total spend last 90 days' or 'top 5 vendors' or 'overdue invoices'."}
    exec_res = run_sql(sql)
    return {"sql": sql, "results": exec_res}
