import { axiosBase3 } from "../../Helpers/axios"
import { response } from "../../Helpers/response"

const ZeepayLoginService = async () => {
    try {
        const payload = {
            grant_type: process.env.ZEEPAY_GRANT_TYPE ?? 'password',
            client_secret: process.env.ZEEPAY_CLIENT_SECRET ?? 'HJCbGJPfPpXM1aBQ4p4QuDGqiLzVcUQZOzIG6Fgr',
            client_id: process.env.ZEEPAY_CLIENT_ID ?? '320',
            password: process.env.ZEEPAY_PASSWORD ?? 'Admin@123',
            username: process.env.ZEEPAY_USERNAME ?? 'admin@senditoo.com',
        };

        // Convert payload to application/x-www-form-urlencoded string
        const formBody = Object.entries(payload)
            .map(([key, value]) => encodeURIComponent(key) + '=' + encodeURIComponent(value))
            .join('&');

        const loginDataResponse = await axiosBase3.post('oauth/token', formBody, {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        });

        return loginDataResponse.data;
    } catch (error) {
        throw error;
    }
}

export {
    ZeepayLoginService
}