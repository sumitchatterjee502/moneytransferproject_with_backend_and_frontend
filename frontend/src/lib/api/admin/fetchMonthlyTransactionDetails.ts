// import axios from "axios";
import { adminAxiosInstance } from "@/utils/axios";

export async function fetchMonthlyTransactionDetails(token: string){
    const {data} = await adminAxiosInstance.post(
        `admin/monthly-transactions`,{},
        {
            headers:{
                Authorization: `Bearer ${token}`
            }
        }
    )
    return data
}
 
 
 
 
 
export async function fetchMonthlyDetails(token: string){
    const {data} = await adminAxiosInstance.post(
        `admin/dashboard/monthly-users-counts`,{},
        {
            headers:{
                Authorization: `Bearer ${token}`
            }
        }
    )
    return data
}