'use client';

import React from 'react';
import { AdminProvider } from '@/components/AdminContext';
import { AdminSidebarShell } from '@/components/AdminSidebarShell';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminProvider>
      <AdminSidebarShell>{children}</AdminSidebarShell>
    </AdminProvider>
  );
}
