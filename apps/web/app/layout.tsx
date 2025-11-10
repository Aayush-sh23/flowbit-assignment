import './globals.css'
import React from 'react'
import Link from 'next/link'
export const metadata = { title: 'Flowbit Analytics', description: 'Figma-styled dashboard' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="container">
          <div className="app-grid">
            <aside className="sidebar">
              <div className="brand">
                <img src="/logo.png" alt="logo" />
                <div>Buchhaltung</div>
              </div>
              <div style={{marginTop:16}}>
                <Link href="/" className="nav-item active">Dashboard</Link>
                <Link href="/invoices" className="nav-item">Invoice</Link>
                <Link href="#" className="nav-item">Other files</Link>
                <Link href="#" className="nav-item">Departments</Link>
                <Link href="#" className="nav-item">Users</Link>
                <Link href="#" className="nav-item">Settings</Link>
              </div>
              <div style={{position:'absolute', bottom:20}}> <div className="pale">Flowbit AI</div></div>
            </aside>
            <main>
              <div className="topbar">
                <div style={{display:'flex',alignItems:'center',gap:12}}>
                  <h2 style={{margin:0}}>Dashboard</h2>
                  <div className="pale">Overview</div>
                </div>
                <div style={{display:'flex',alignItems:'center',gap:12}}>
                  <div className="small pale">Amit Jadhav</div>
                  <img src="/avatar.png" style={{width:36,height:36,borderRadius:20}} />
                </div>
              </div>
              {children}
            </main>
          </div>
        </div>
      </body>
    </html>
  )
}
