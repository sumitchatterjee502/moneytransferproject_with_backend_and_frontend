import axios from "axios";
import { adminAxiosInstance } from "@/utils/axios";

export type CreateBusinessPayload = {
    parameter: string,
    value: string,
    description: string
};


export async function fetchBusinessList(token:string){
    console.log("api tken",token)
    try{
        const res = await adminAxiosInstance.post(
            `admin/business-parameters`,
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

export async function businessCreate(payload: CreateBusinessPayload, token:string){
    try{
        const res = await adminAxiosInstance.post(
            `admin/business-parameter`,
            payload,
            {
                headers:{
                    Authorization : `Bearer ${token}`
                }
            }
        )
        return res

    }catch(err){
        console.log(err)
    }
}


export async function updateBusiness(id:number, payload:CreateBusinessPayload, token:string){
    try{
        const res = await adminAxiosInstance.put(
            `admin/business-parameter/update/${id}`,
            payload,
            {
                headers :{
                    Authorization : `Bearer ${token}`
                }
            }
        )
        console.log(res)

    }catch(err){
        console.log(err)
    }
}


export async function businessDetails(id: string, token:string){
    console.log(id)
    try{
        const res = await adminAxiosInstance.get(
            `admin/business-parameter/${id}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        )
        console.log(res)
        return res.data
    }catch(err){

    }
}