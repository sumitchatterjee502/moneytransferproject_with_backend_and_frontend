// src/app/(admin)/admin/listing-details/[id]/page.tsx
import React from 'react'
import CustomerDetails from '../_section/CustomerDetails'
import AdminLayout from '../../AdminLayout'

type PageProps = {
  params: { id: string };
  searchParams: { from?: 'customers' | 'operator-management' };
};

const DetailsPage = ({ params, searchParams }: PageProps) => {
  const { id } = params;
  return (
    <AdminLayout>
      <CustomerDetails companyId={id} fromRoute={searchParams?.from} />
    </AdminLayout>
  )
}

export default DetailsPage
