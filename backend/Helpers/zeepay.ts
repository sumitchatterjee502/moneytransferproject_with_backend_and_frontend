import { axiosBase3 } from "./axios";

type AuthenticateResponse = {
    access_token: string;
    token_type?: string;
    expires_in?: number;
    refresh_token?: string;
};

const formEncode = (payload: Record<string, string | number>): string => {
    return Object.entries(payload)
        .map(([key, value]) => encodeURIComponent(key) + "=" + encodeURIComponent(String(value)))
        .join("&");
};

export const zeepayAuthenticate = async (): Promise<AuthenticateResponse> => {
    const payload = {
        grant_type: "password",
        client_secret: process.env.ZEEPAY_CLIENT_SECRET || "HJCbGJPfPpXM1aBQ4p4QuDGqiLzVcUQZOzIG6Fgr",
        client_id: process.env.ZEEPAY_CLIENT_ID || "320",
        password: process.env.ZEEPAY_PASSWORD || "Admin@123",
        username: process.env.ZEEPAY_USERNAME || "admin@senditoo.com"
    };

    const body = formEncode(payload);

    const { data } = await axiosBase3.post<AuthenticateResponse>("oauth/token", body, {
        headers: {
            "Content-Type": "application/x-www-form-urlencoded"
        }
    });

    return data;
};

export type CashPickupParams = {
    amount: number;
    send_amount: number;
    sender_country: string; // e.g. GHA
    sending_currency: string; // e.g. GHS
    sender_first_name: string;
    sender_last_name: string;
    receiver_first_name: string;
    receiver_last_name: string;
    receiver_msisdn: string; // phone number without +
    receiver_country: string; // e.g. GHA
    receiver_currency: string; // e.g. GHS
    transaction_type: string; // e.g. CR
    ext_id: string; // unique id from our system
    redeem_code?: string; // optional custom redeem code
};

export const zeepayCashPickup = async (params: CashPickupParams): Promise<any> => {
    const auth = await zeepayAuthenticate();

    const body = formEncode({
        ...params,
        service_type: "Pickup"
    } as unknown as Record<string, string | number>);

    const headers: Record<string, string> = {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Bearer ${auth.access_token}`
    };

    if (params.redeem_code) {
        headers["X-INSNTMNY-REDEEM-CODE"] = params.redeem_code;
    }

    const {data} = await axiosBase3.post("api/payouts", body, { headers });
    console.log("🔍 Zeepay Cash Pickup Response:", data);
    return data;
};


