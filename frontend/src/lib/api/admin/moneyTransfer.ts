// import axios from "axios";
import { adminAxiosInstance } from "@/utils/axios";

export async function listOfCity(token: string, payload:any){
    
    try{
        const res = await adminAxiosInstance.post(
            // `${process.env.NEXT_PUBLIC_ADMIN_API_URL}/admin/cities/create`,
            `admin/cities/create`,
            payload,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        )
        return res
    }catch(err){
        console.log(err)
    }
}

export async function fetchCityList(token: string){
    
    try{
        const res = await adminAxiosInstance.post(
            // `${process.env.NEXT_PUBLIC_ADMIN_API_URL}/admin/cities/list`,
            `admin/cities/list`,
            {},
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        )
        return res.data
    }catch(err){
        console.log(err)
    }
}

export async function cityUpdate(token: string, id:number, payload:any){
    
    try{
        const res = await adminAxiosInstance.put(
            // `${process.env.NEXT_PUBLIC_ADMIN_API_URL}/admin/cities/update/${id}`,
            `admin/cities/update/${id}`,
            payload,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        )
        return res.data
    }catch(err){
        console.log(err)
    }
}

export async function deleteCity(token: string, id:number){
    console.log("delete access")
    
    try{
        const res = await adminAxiosInstance.delete(
            // `${process.env.NEXT_PUBLIC_ADMIN_API_URL}/admin/cities/delete/${id}`,
            `admin/cities/delete/${id}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        )
        return res.data
    }catch(err){
        console.log(err)
    }
}

export async function createPurpose(token: string, payload: any){
    console.log("delete access")
   
    
    try{
        const res = await adminAxiosInstance.post(
            // `${process.env.NEXT_PUBLIC_ADMIN_API_URL}/admin/purposes/create`,
            `admin/purposes/create`,
            payload,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        )
        return res.data
    }catch(err:any){
        console.log(err.response.data)
        throw new Error(err.response.data.message || "Failed to create purpose")
    }
}

export async function fetchPurposeList(token: string){
    try{
        const res = await adminAxiosInstance.post(
            // `${process.env.NEXT_PUBLIC_ADMIN_API_URL}/admin/purposes/list`,
            `admin/purposes/list`,
            {},
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        )
        return res.data
    }catch(err){
        console.log(err)
    }
}


export async function deletePurpose(token: string, id:number){
    console.log("delete access")
    
    try{
        const res = await adminAxiosInstance.delete(
            // `${process.env.NEXT_PUBLIC_ADMIN_API_URL}/admin/purposes/delete/${id}`,
            `admin/purposes/delete/${id}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        )
        return res.data
    }catch(err){
        console.log(err)
    }
}

export async function purposeUpdate(token: string, id:number, payload:any){
    
    try{
        const res = await adminAxiosInstance.put(
            // `${process.env.NEXT_PUBLIC_ADMIN_API_URL}/admin/purposes/update/${id}`,
            `admin/purposes/update/${id}`,
            payload,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        )
        return res.data
    }catch(err){
        console.log(err)
    }
}
