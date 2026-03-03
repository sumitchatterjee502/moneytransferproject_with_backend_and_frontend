import React from 'react'
import AdminLayout from '../../AdminLayout'
import BusinessDetails from '../_section/BusinessDetails'

type PageProps = {
  params: {
    id: string;
  };
};

const page = ({ params }: PageProps) => {
    const {id} = params
    console.log(id)
  return (
   <AdminLayout>
    <BusinessDetails businessParameter = {id}/>
   </AdminLayout>
  )
}

export default page
