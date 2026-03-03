// src/app/(admin)/admin/user-listing/page.tsx
'use client';
import React from 'react';
import AdminLayout from '../AdminLayout';
import DashboardListing, { Column } from './_section/DashboardListing';

type Row = { id: number; name: string; email: string };

const columns: Column<Row>[] = [
  { key: 'id', header: 'ID' },
  { key: 'name', header: 'Name' },
  { key: 'email', header: 'Email' },
];

export default function UserListingPage() {
  const data: Row[] = [
    { id: 1, name: 'Demo User', email: 'demo@example.com' },
    { id: 2, name: 'Jane Doe', email: 'jane@example.com' },
  ];

  return (
    <AdminLayout>
      <DashboardListing<Row>
        title="User Listing (Demo)"
        columns={columns}
        data={data}
        total={data.length}
        page={1}
        limit={10}
        loading={false}
        onPageChange={() => {}}
        onLimitChange={() => {}}
      />
    </AdminLayout>
  );
}
