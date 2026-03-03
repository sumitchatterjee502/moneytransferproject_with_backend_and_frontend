// src/app/(admin)/admin/customers/page.tsx
'use client';
import React from 'react';
import AdminLayout from '../AdminLayout';
import Customer from './page.client'; // rename your exported function below to "Customer"

export default function CustomersPage() {
  return (
    <AdminLayout>
      <Customer />
    </AdminLayout>
  );
}
