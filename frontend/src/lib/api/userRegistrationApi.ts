import axiosInstance from "@/utils/axios";

export interface UserRegistrationPayload{
    firstName: string,
    lastName: string,
    email: string,
    mobile: string,
    password: string,
    countryCode: string
}


export interface CreateUserRegistrationResponse {
    error: boolean;
    message: string;
    responseData?: any;
}

export const UserRegistrationApi = async(payload: UserRegistrationPayload ): Promise<CreateUserRegistrationResponse> =>{
    const {data} = await axiosInstance.post<CreateUserRegistrationResponse>("/users/user-registration",
        payload,
    )

    return data;
}