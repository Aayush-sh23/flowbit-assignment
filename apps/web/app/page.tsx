'use client'
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Line } from 'react-chartjs-2';
import { Chart, LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend, BarElement } from 'chart.js';
Chart.register(LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend, BarElement);

export default function Page() {
  const [stats, setStats] = useState<any>(null);
  const [trends, setTrends] = useState<any[]>([]);
  const API = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:3001';

  useEffect(()=>{
    axios.get(`${API}/stats`).then(r=>setStats(r.data)).catch(console.error);
    axios.get(`${API}/invoice-trends`).then(r=>setTrends(r.data)).catch(console.error);
  },[]);

  const lineData = {
    labels: trends.map(t=>t.month),
    datasets: [
      { label: 'Total Spend', data: trends.map(t=>t.totalSpend), borderColor: '#4338ca', backgroundColor:'rgba(67,56,202,0.06)', tension:0.4 }
    ]
  };

  return (
    <div>
      <section className="metrics">
        <div className="card">
          <div className="label">Total Spend (YTD)</div>
          <div className="value">€ {stats ? stats.totalSpendYTD.toFixed(2) : '—'}</div>
          <div className="small pale">+8.2% from last month</div>
        </div>
        <div className="card">
          <div className="label">Total Invoices Processed</div>
          <div className="value">{stats ? stats.totalInvoicesProcessed : '—'}</div>
          <div className="small pale">+8.2% from last month</div>
        </div>
        <div className="card">
          <div className="label">Documents Uploaded</div>
          <div className="value">{stats ? stats.documentsUploaded : '—'}</div>
          <div className="small pale">This Month</div>
        </div>
        <div className="card">
          <div className="label">Average Invoice Value</div>
          <div className="value">€ {stats ? stats.averageInvoiceValue.toFixed(2) : '—'}</div>
          <div className="small pale">+8.2% from last month</div>
        </div>
      </section>

      <section className="layout-grid">
        <div className="card" style={{minHeight:360}}>
          <h3 style={{marginTop:0}}>Invoice Volume + Value Trend</h3>
          <div style={{height:260}}>
            <Line data={lineData} />
          </div>
        </div>

        <div className="card">
          <h3 style={{marginTop:0}}>Spend by Vendor (Top 10)</h3>
          <div className="pale">Vendor spend with cumulative percentage distribution</div>
          <VendorBars api={API} />
        </div>
      </section>

      <section className="charts-grid">
        <div className="card">
          <h4 style={{marginTop:0}}>Spend by Category</h4>
          <CategoryDonut api={API} />
        </div>
        <div className="card">
          <h4 style={{marginTop:0}}>Cash Outflow Forecast</h4>
          <CashBars api={API} />
        </div>
      </section>

      <div className="card" style={{marginTop:14}}>
        <h3 style={{marginTop:0}}>Invoices by Vendor</h3>
        <InvoicesTable api={API} />
      </div>
    </div>
  )
}

// small components below
function VendorBars({api}:{api:string}){
  const [data,setData]=useState<any[]>([]);
  useEffect(()=>{ axios.get(`${api}/vendors/top10`).then(r=>setData(r.data)).catch(console.error); },[]);
  return <div style={{display:'flex',flexDirection:'column',gap:8,marginTop:8}}>
    {data.map((d:any,i:number)=> <div key={i} style={{display:'flex',alignItems:'center',gap:8}}>
      <div style={{width: '70%'}}>
        <div style={{height:18,background:'#eef2ff',borderRadius:8,position:'relative'}}>
          <div style={{position:'absolute',left:0,top:0,height:18,borderRadius:8,width:`${Math.min(100, (d.totalSpend/ (data[0]?.totalSpend||1))*100)}%`, background:'#c7b3ff'}} />
        </div>
      </div>
      <div style={{flex:1,textAlign:'right',fontWeight:600}}>€ {d.totalSpend.toFixed(2)}</div>
    </div>)}
  </div>
}

function CategoryDonut({api}:{api:string}){
  const [data,setData]=useState<any[]>([]);
  useEffect(()=>{ axios.get(`${api}/category-spend`).then(r=>setData(r.data)).catch(console.error); },[]);
  const total = data.reduce((s:any,d:any)=>s+(d.totalSpend||0),0);
  return <div style={{display:'flex',alignItems:'center',gap:12}}>
    <div style={{width:120,height:120,borderRadius:999,background:'conic-gradient(#3b82f6 0% 40%, #fb7185 40% 70%, #f59e0b 70% 100%)'}}></div>
    <div>
      {data.map((d:any,i:number)=> <div key={i} style={{display:'flex',justifyContent:'space-between',width:160}}><div className="small">{d.category}</div><div className="small">€ {d.totalSpend.toFixed(2)}</div></div>)}
    </div>
  </div>
}

function CashBars({api}:{api:string}){
  const [data,setData]=useState<any[]>([]);
  useEffect(()=>{ axios.get(`${api}/cash-outflow`).then(r=>setData(r.data)).catch(console.error); },[]);
  return <div style={{display:'flex',flexDirection:'column',gap:8}}>
    {data.map((d:any,i:number)=> <div key={i} style={{display:'flex',alignItems:'center',gap:8}}>
      <div style={{width: '60%'}}>
        <div style={{height:24,background:'#f1f5f9',borderRadius:8,position:'relative'}}>
          <div style={{position:'absolute',left:0,top:0,height:24,borderRadius:8,width:`${Math.min(100, (d.total / (data[0]?.total||1))*100)}%`, background:'#111827'}} />
        </div>
      </div>
      <div style={{flex:1,textAlign:'right',fontWeight:700}}>€ {d.total.toFixed(2)}</div>
    </div>)}
  </div>
}

function InvoicesTable({api}:{api:string}){
  const [invoices,setInvoices]=useState<any[]>([]);
  useEffect(()=>{ axios.get(`${api}/invoices?page=1&pageSize=8`).then(r=>setInvoices(r.data.data)).catch(console.error); },[]);
  return (
    <table className="table">
      <thead><tr><th>Vendor</th><th>Date</th><th>Invoice</th><th>Amount</th></tr></thead>
      <tbody>
        {invoices.map((inv:any)=> <tr key={inv.id}><td>{inv.vendor?.name || inv.vendor}</td><td>{inv.invoiceDate? new Date(inv.invoiceDate).toLocaleDateString():'—'}</td><td>{inv.invoiceNumber}</td><td>€ {inv.invoiceTotal?.toFixed?inv.invoiceTotal.toFixed(2):inv.invoiceTotal}</td></tr>)}
      </tbody>
    </table>
  )
}
