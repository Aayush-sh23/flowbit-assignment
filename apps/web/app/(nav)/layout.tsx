import React from 'react';
import Link from 'next/link';

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-6 gap-6">
      <aside className="col-span-1">
        <nav className="space-y-2">
          <Link className="block p-2 bg-white rounded shadow" href="/">Dashboard</Link>
          <Link className="block p-2 bg-white rounded shadow" href="/invoices">Invoices</Link>
        </nav>
      </aside>
      <div className="col-span-5">{children}</div>
    </div>
  )
}
