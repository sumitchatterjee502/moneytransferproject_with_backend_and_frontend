import axios from "axios";
import { adminAxiosInstance } from "@/utils/axios";

interface companyDetailsId{
    id: string,
    token: string
}

export async function fetchCustomerdetails({id, token}:companyDetailsId){
    const res = await adminAxiosInstance.get(
        `admin/user/${id}/with-transactions`,
        {
            headers:{
                Authorization: `Bearer ${token}`
            }
        }
    )
    console.log(res)
    return res
}