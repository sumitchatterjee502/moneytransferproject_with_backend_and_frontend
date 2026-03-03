import axios from "axios";
import dotenv from "dotenv";
import https from "https";
import UserLoginModel from "../App/model/UserLoginModel";
import UserRegistration from "../App/model/UserRegistration";
import {countryCodeToCountry, countryCodeToNationality, countryCodeToDetails} from "./countryCodeToNationality";
import { insertPaymentGatewayLog } from "./paymentGatewayLogHelper";
import ApiLog from "../App/model/ApiLogModel";

dotenv.config();

const INDIGO_API_URL = process.env.INDIGO_API_URL;
const INSTITUTION_NUMBER = process.env.INDIGO_INSTITUTION_NUMBER;
const AUTH_TOKEN = process.env.INDIGO_API_AUTH_TOKEN;
const APPLICATION_ID = process.env.INDIGO_API_APPLICATION_ID;

/**
 * Creates a customer payment profile asynchronously (non-blocking)
 * @param userId - user ID
 */
export async function createCustomerPaymentProfile(userId: number) {
    // Fire-and-forget async
    (async () => {
        try {
            // console.log("INDIGO_API_URL:", INDIGO_API_URL);
            // console.log("INSTITUTION_NUMBER:", INSTITUTION_NUMBER);
            // console.log("AUTH_TOKEN:", AUTH_TOKEN ? "****" : undefined);
            // console.log("APPLICATION_ID:", APPLICATION_ID);

            if (!INDIGO_API_URL || !INSTITUTION_NUMBER || !AUTH_TOKEN || !APPLICATION_ID) {
                await ApiLog.create({
                    method: null,
                    url: null,
                    headers: null,
                    body: null,
                    userId: String(userId) ?? null,
                    response: 'Missing required environment variables.',
                    statusCode: 400,
                });
                throw new Error("Missing required environment variables.");
            }

            // Fetch user info with registration data
            const userData = await UserLoginModel.findOne({
                include: [
                    {
                        model: UserRegistration,
                        as: "user",
                        where: { userId, isemailverified: 1, isuseractive: 1 },
                    },
                ],
                where: { isloginactive: 1 },
                attributes: ["userId"],
            });

            if (!userData) {
                console.warn(`⚠️ User not found or inactive: ${userId}`);
                await ApiLog.create({
                    method: null,
                    url: null,
                    headers: null,
                    body: null,
                    userId: String(userId) ?? null,
                    response: 'User not found or inactive.',
                    statusCode: 400,
                });
                return;
            }

            const user = (userData.get("user") as any) || {};

            // Get country details using alpha2 code
            const countryCode = user.countryCode?.toUpperCase();
            const countryDetails = countryCodeToDetails[countryCode] || null;
            const alpha2Code = countryDetails?.alpha2 || countryCode || "Unknown";

            // Build payload
            const payload = JSON.stringify({
                customerExternalId: Number(user.id) || 0,
                username: user.email ?? "",
                firstName: user.firstname ?? "",
                otherNames: "",
                lastName: user.lastname ?? "",
                nationality: countryDetails?.nationality || countryCodeToNationality[countryCode] || "Unknown",
                dateOfBirth: user.dob
                    ? new Date(user.dob).toISOString()
                    : new Date().toISOString(),
                gender: user.gender ?? "Male",
                placeOfBirth: user.placeOfBirth ?? "Unknown",
                emails: [
                    {
                        emailAddress: user.email ?? "",
                        isPreferedEmail: true,
                    },
                ],
                phoneNumbers: [
                    {
                        phoneNumber: `${countryDetails?.phoneCode || countryCodeToCountry[countryCode] || ""}${String(user.mobile ?? "").replace(/^0/, "")}`,
                        isPreferredPhoneNumber: true,
                    },
                ],
                addresses: [
                    {
                        unitNumber: 0,
                        streetName: [user.addressone, user.addresstwo].filter(Boolean).join(", ") || "",
                        city: user.city ?? "",
                        state: user.state ?? "",
                        zipCode: user.postalcode ?? "",
                        country: user.country ?? "",
                        addressTypeId: 1,
                    },
                ],
                identities: [
                    {
                        identityNumber: String(user.email ?? ""),
                        idExpiryDate: new Date().toISOString(),
                        identityTypeId: 1,
                        isPrefferedIdentity: true,
                    },
                ],
                customerTypeSegmentId: 1,
                customerAdditionalDetails: [
                    {
                        detailName: "Default",
                        detailInformation: "Created from API",
                    },
                ],
                status: "Active",
                displayName: `${user.firstname} ${user.lastname}`,
                preferredLanguages: [
                    {
                        languageName: "English",
                    },
                ],
            });

            await insertPaymentGatewayLog({
                userId: user.id,
                username: user.username,
                endpoint: `${INDIGO_API_URL}/customers/onboard-customer`,
                requestPayload: payload,
                responsePayload: {},
                statusCode: 0,
            });

            
            console.log(`➡️ Creating payment profile for user ${userId} with payload:`, payload);
            // Allow self-signed certificates in dev mode
            const httpsAgent =
                process.env.NODE_ENV !== "production"
                    ? new https.Agent({ rejectUnauthorized: false })
                    : undefined;

            const url = `${INDIGO_API_URL}/customers/onboard-customer`;

            const headers = {
                "Content-Type": "application/json",
                institutionNumber: INSTITUTION_NUMBER,
                AuthToken: AUTH_TOKEN,
                applicationId: APPLICATION_ID,
            };

            // ✅ Make request (SSL safe)
            const axiosConfig = { headers, httpsAgent };

            const response = await axios.post(url, payload, axiosConfig);

            await ApiLog.create({
                method: 'post',
                url: `${INDIGO_API_URL}/customers/onboard-customer`,
                headers: JSON.stringify(headers),
                body: JSON.stringify(payload),
                userId: String(userId) ?? null,
                response: JSON.stringify(response.data),
                statusCode: response.status,
            });
            // better logging to inspect returned shape
            console.log('response status:', response.status);
            console.log('response data:', JSON.stringify(response.data, null, 2));

            const responseData: any = response?.data || {};
            const statusCode = responseData?.status ?? response?.status ?? null;
            const acceptedStatus = responseData?.accepted ?? true;

            if (statusCode !== 200 || !acceptedStatus) {
                // get the customer id if available in payment gateway
                const errorMessage = `Failed to create payment profile. Status: ${statusCode}, Accepted: ${acceptedStatus}`;
                
                // ✅ Log the failed gateway hit
                await insertPaymentGatewayLog({
                    userId: user.id,
                    username: user.username,
                    endpoint: url,
                    requestPayload: payload,
                    responsePayload: responseData,
                    statusCode,
                });

                console.error(`❌ ${errorMessage} for user ${userId}`);
                throw new Error(errorMessage);
            }else{
            console.log('responseData:', JSON.stringify(responseData, null, 2));
            console.log('responseData.resource:', JSON.stringify(responseData.resource, null, 2));
            const paymentId =
                responseData?.resource?.profile?.customerId ||
                responseData?.resource?.profile?.customerExternalId ||
                responseData?.resource?.customer?.customerExternalId ||
                responseData?.resource?.customer?.identities?.[0]?.identityNumber ||
                responseData?.resourceId ||
                null;

            // ✅ Update UserRegistration with payment info
            await UserRegistration.update(
                {
                    user_payment_id: paymentId,
                    response_json: JSON.stringify(responseData),
                },
                { where: { userId: user.userId ?? user.id ?? userId } }
            );

            // ✅ Log gateway hit
            await insertPaymentGatewayLog({
                userId: user.id,
                username: user.username,
                endpoint: url,
                requestPayload: payload,
                responsePayload: responseData,
                statusCode,
            });

            console.log(`✅ Payment profile created for user ${userId}: ${paymentId}`);
        }
        } catch (err: any) {
            console.error(`❌ Error creating payment profile for user ${userId}:`, err?.response?.data || err.message || err);
            // Log the failed gateway hit if possible
            try {
                await insertPaymentGatewayLog({
                    userId: String(userId),
                    username: undefined,
                    endpoint: `${INDIGO_API_URL}/customers/onboard-customer`,
                    requestPayload: (typeof err?.config?.data === "string" ? err.config.data : undefined) ?? null,
                    responsePayload: err?.response?.data ?? { message: err?.message },
                    statusCode: err?.response?.status ?? null,
                });
            } catch (logErr) {
                console.error("Failed to insert payment gateway log for error:", logErr);
            }
        }
    })(); // fire-and-forget
}
