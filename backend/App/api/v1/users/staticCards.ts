import { Request, Response } from 'express';
//import { AesDecryption } from '../../../../Utils/util';
import axios from "axios";
import dotenv from "dotenv";
import https from "https";
import UserLoginModel from "../../../../App/model/UserLoginModel";
import UserRegistration from "../../../../App/model/UserRegistration";
import FirstCardPayment from "../../../../App/model/FirstCardPayment";
import { Op } from 'sequelize';

dotenv.config();

// Existing card path – proceed with payment processing
const staticCards = async (req: Request, res: Response): Promise<void> => {
 // try {
    const INDIGO_API_URL = process.env.INDIGO_API_URL;
    const INSTITUTION_NUMBER = process.env.INDIGO_INSTITUTION_NUMBER;
    const AUTH_TOKEN = process.env.INDIGO_API_AUTH_TOKEN;
    const APPLICATION_ID = process.env.INDIGO_API_APPLICATION_ID;
    const INDIGO_API_MERCHANT_ID = process.env.INDIGO_API_MERCHANT_ID;
    //const { userId } = req.body ||;
    const userId = (req as any)?.user?.id;
    console.log("Request userId:", userId);
    if (!userId) {
      res.status(400).json({ error: true, message: 'User Id is required', responseData: [] });
      return;
    }

    //const userIdData = AesDecryption(userId) as string;

    const userData = await UserRegistration.findOne({
            where: { id: userId, isuseractive: 1 }
        });

    //console.log("User Data:", userData);

    if (!userData) {
      res.status(403).json({ error: true, message: 'User is not active or does not exist', responseData: [] });
      return;
    }

    const userPaymentId = (userData as any)?.user_payment_id;
    const userNameId = (userData as any)?.userId;
    console.log("User Payment ID:", userPaymentId);
    if (!userPaymentId) {
      res.status(400).json({ error: true, message: 'No payment profile found for user', responseData: [] });
      return;
    }

    if (!INDIGO_API_URL || !INSTITUTION_NUMBER || !AUTH_TOKEN || !APPLICATION_ID || !INDIGO_API_MERCHANT_ID) {
      res.status(500).json({ error: true, message: 'Missing Veneka API configuration', responseData: [] });
      return;
    }

    // load existing saved cards for this user so we can mark status (or exclude them)
    let existingCardStatusMap = new Map<string, string>();
    let existingCardPaymentMethodIds = new Set<number>();
    let existingCardKeys = new Set<string>();
    let dbCardCount = 0;
    try {
      const existingRows = await FirstCardPayment.findAll({
        where: { userId: userNameId, is_first_transaction_completed:{[Op.in]: [1,2]} } // adjust column name if different
      });
      dbCardCount = existingRows.length;
      console.log(`Found ${dbCardCount} existing cards for user ${userId}`);
      existingRows.forEach((r: any) => {
        // Store paymentMethodId for direct matching
        if (r.paymentMethodId) {
          existingCardPaymentMethodIds.add(Number(r.paymentMethodId));
        }
        
        // attempt to derive first4, last4 and brand from db row
        const rawNum = (r.card_number || r.cardNumber || '') + '';
        const digits = (rawNum.match(/\d/g) || []).join(''); // only digits if full PAN stored
        const first4 = digits ? digits.slice(0, 4) : ((r.first4 || r.card_first4 || '') + '').trim();
        const last4 = digits ? digits.slice(-4) : ((r.last4 || r.card_last4 || '') + '').trim();
        const brand = ((r.card_brand || r.brand || r.cardBrand) + '').trim();
        const status = (r.status || r.card_status || 'PENDING');

        if (first4 || last4) {
          const key = `${first4}|${last4}|${brand || ''}`; // brand may be empty
          existingCardStatusMap.set(key, status);
          existingCardKeys.add(key);
        }
      });
    } catch (dbErr) {
      console.warn('FirstCardPayment lookup failed, continuing without status mapping:', dbErr);
    }

    // call Veneka API
    const base = INDIGO_API_URL.replace(/\/$/, '');
    const apiPath = '/api/payments/customer-payment-methods';
    // avoid duplicate "/api" when INDIGO_API_URL already contains "/api"
    const path = apiPath.startsWith('/api') && base.endsWith('/api') ? apiPath.replace(/^\/api/, '') : apiPath;
    const fullUrl = `${base}${path}?customerId=${encodeURIComponent(userPaymentId)}&merchantId=${encodeURIComponent(INDIGO_API_MERCHANT_ID)}`;
    console.log('Veneka fullUrl:', fullUrl);

    const reqConfig: any = {
      method: 'get',
      maxBodyLength: Infinity,
      url: fullUrl,
      headers: {
        accept: 'text/plain',
        institutionNumber: INSTITUTION_NUMBER,
        AuthToken: AUTH_TOKEN,
        applicationId: APPLICATION_ID,
      },
      // if Veneka uses self-signed certs on custom port (remove in production)
      httpsAgent: new https.Agent({ rejectUnauthorized: false }),
      timeout: 10000,
      // return all statuses so we can inspect non-2xx responses instead of throwing
      validateStatus: () => true,
      responseType: 'json'
    };

    console.log('Veneka request:',reqConfig);

    try {
      const axiosResponse = await axios.request(reqConfig);
      console.log("Veneka API Response status:", axiosResponse.status);
      console.log("Veneka API Response data:", axiosResponse.data);
      // If the upstream returned an error status, propagate with details
      if (axiosResponse.status >= 200 && axiosResponse.status < 300) {
        const raw = axiosResponse.data;
        const transformed = Array.isArray(raw)
          ? raw
              .map((pm: any) => {
                const fields = Array.isArray(pm.paymentMethodFieldDetails) ? pm.paymentMethodFieldDetails : [];
                const get = (name: string) => {
                  const f = fields.find((x: any) => (x.name || '').toLowerCase() === name.toLowerCase());
                  return f ? f.value : undefined;
                };
                const card_holder = get('card_holder') || '';
                
                const cardMasked = (get('card_number') || '').toString().trim(); // e.g. "411111******1111"
                const cardDigits = (cardMasked.match(/\d/g) || []).join(''); // only digits from masked value
                const venFirst4 = cardDigits.slice(0, 4);
                const venLast4 = cardDigits.slice(-4);
                const venBrand = ((get('card_brand') || get('brand') || get('cardBrand')) + '').trim();
                const card_token = get('card_token') || get('CardToken') || '';
                // compose keys to check: prefer brand-specific match, fallback to brand-empty match
                const keysToCheck = [
                  `${venFirst4}|${venLast4}|${venBrand || ''}`,
                  `${venFirst4}|${venLast4}|` // brand-empty fallback
                ];

                let status = 'PENDING';
                let isInDatabase = false;
                
                // Check if card is in database by paymentMethodId (most reliable)
                if (pm.paymentMethodId && existingCardPaymentMethodIds.has(Number(pm.paymentMethodId))) {
                  isInDatabase = true;
                }
                
                // Check by card key (first4|last4|brand)
                for (const k of keysToCheck) {
                  if (existingCardKeys.has(k)) {
                    isInDatabase = true;
                    if (existingCardStatusMap.has(k)) {
                      status = existingCardStatusMap.get(k) || 'PENDING';
                    }
                    break;
                  }
                }

                return {
                  paymentMethodId: pm.paymentMethodId,
                  card_number: cardMasked,
                  name_on_card: card_holder,
                  CardToken: card_token,
                  card_brand: venBrand || undefined,
                  first4: venFirst4 || undefined,
                  last4: venLast4 || undefined,
                  status,
                  _isInDatabase: isInDatabase // internal flag for filtering
                };
              })
              .filter(Boolean)
              // If database has 2 or fewer cards, show only those cards
              .filter((c: any) => {
                if (dbCardCount <= 2) {
                  return c._isInDatabase === true;
                }
                // If more than 2 cards in database, show all from API
                return true;
              })
              // Remove internal flag before returning
              .map((c: any) => {
                const { _isInDatabase, ...rest } = c;
                return rest;
              })
          : [];

        res.status(200).json({ status: 'success', responseData: transformed });
      } else {
        res.status(502).json({ error: true, message: 'Veneka responded with an error', status: axiosResponse.status, details: axiosResponse.data });
      }
    } catch (err: any) {
      // Extra debugging info for network or TLS issues
      console.error('Veneka API unexpected error:', {
        message: err?.message,
        code: err?.code,
        config: err?.config && { url: err.config.url, headers: err.config.headers },
        toJSON: typeof err?.toJSON === 'function' ? err.toJSON() : undefined,
        responseStatus: err?.response?.status,
        responseData: err?.response?.data
      });
      res.status(502).json({ error: true, message: 'Failed to retrieve cards from Veneka (network error)', details: err?.message || err });
    }
  // } catch (err: any) { catch (err: any) {
  //   const msg = err?.response?.data ?? err?.message ?? 'Unknown error';//   const msg = err?.response?.data ?? err?.message ?? 'Unknown error';
  //   res.status(502).json({ error: true, message: 'Failed to retrieve cards from Veneka', details: msg });  //   res.status(502).json({ error: true, message: 'Failed to retrieve cards from Veneka', details: msg });
  // }
};



export default staticCards;
