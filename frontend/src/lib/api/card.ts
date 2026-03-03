// src/lib/api/card.ts
import axios from "axios";
import axiosInstance from "@/utils/axios";
import creditCardType from "credit-card-type";

export type Card = {
  id: string;              // paymentMethodId
  brand: string;           // detected brand
  last4: string;           // last 4 digits
  nameOnCard: string;
  token: string;           // CardToken
  fullNumber?: string;     // (optional) only if you really need it
};

export type CardResponse = {
  status?: string;
  cards: Card[];
  error?: boolean;
  message?: string;
};

const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "";

function authHeader(token?: string) {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/**
 * Fetch user's saved/static cards
 */

const getBrandFromNumber = (num: string): string => {
  const normalized = (num || "").replace(/\s+/g, "");
  const result = creditCardType(normalized);
  if (result.length > 0) {
    const res = result[0];
    return res?.niceType || res?.type?.toUpperCase() || "Visa";
  }

  // custom fallback rules
  if (normalized.startsWith("4")) return "Visa";
  if (/^5[1-5]/.test(normalized)) return "Mastercard";
  if (/^3[47]/.test(normalized)) return "Amex";

  // 👇 change this:
  return "Visa"; // instead of "Card"
};


export const fetchStaticCards = async (token: string): Promise<CardResponse> => {
  //const url = "https://sendbe.dapl.live/api/v1/users/static-cards";
  const url = process.env.NEXT_PUBLIC_ADMIN_API_URL + "v1/users/static-cards";

  const res = await axios.post(
    url,
    {}, // body if backend expects anything, else leave empty object
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    }
  );

  const data = res.data;

  // 🔴 If backend says error: true, treat as failure (no cards)
  if (data?.error) {
    return {
      error: true,
      message:
        data?.message ||
        data?.details ||
        "Failed to fetch saved cards.",
      cards: [],
    };
  }

  const cards: Card[] = (data?.responseData || []).map((c: any) => ({
    id: String(c.paymentMethodId),
    brand: getBrandFromNumber(c.card_number),
    last4: String(c.card_number).slice(-4),
    nameOnCard: c.name_on_card,
    token: c.CardToken,
    fullNumber: c.card_number,
  }));

  return { cards, error: false };
};


/**
 * Initiate payment using a NEW card (card details provided)
 * payload example:
 * {
 *  userId: "USER123",
 *  amount: 50.25,
 *  currency: "GBP",
 *  card: {
 *    cardNumber: "4111111111111111",
 *    brand: "VISA",
 *    expiryMonth: 12,
 *    expiryYear: 2028
 *  }
 * }
 */
// export async function initiatePaymentNewCard(
//   token: string | undefined,
//   payload: {
//     userId: string;
//     transactionType:number,
//     transactionRef:string,
//     amount: number;
//     currency: string;
//     card: {
//       cardNumber: string;
//       brand?: string;
//       expiryMonth: number;
//       expiryYear: number;
//       name_on_card?: string;
//       cvv?: string;
//     };
//   }
// )
export async function initiatePaymentNewCard(
  token: string | undefined,
  payload: string
) {
  try {
    const url = `/users/initiate-payment`;
    const res = await axiosInstance.post(url, payload, {
      headers: {
        ...authHeader(token),
        'Content-Type': 'text/plain',
      },
    });
    return res.data;
  } catch (err: any) {
    // ⭐ UPDATED: always build a normalized error object
    if (err?.response) {
      const data = err.response.data ?? {};

      //console.error("initiatePaymentNewCard API error →", data);

      return {
        error: true,
        message:
          (data && data.message) ||
          err.message ||
          "Failed to initiate payment (new card)",
        responseData: data,
      };
    }

    // No HTTP response at all (network issue etc.)
    throw new Error(err?.message || "Failed to initiate payment (new card)");
  }
}


/**
 * Initiate payment using an EXISTING saved card
 * payload example:
 * {
 *  userId: "USER123",
 *  amount: 50.25,
 *  card: { id: "card_1" }
 * }
 *
 * Note: The sample you gave uses string id like "card_1". We map numeric ids (from static-cards) to "card_{id}".
 */
export type ExistingCardPaymentPayload = {
  userId: string;
  amount: number;
  transactionType: number;     // will be 3 in your case
  transactionRef: string;      // e.g. "TXN00005"
  currency: string;            // "GBP"
  card: {
    CardToken: string;
    paymentMethodId: string | number;
  };
};

export async function initiatePaymentExistingCard(
  token: string | undefined,
  payload: string
) {
  try {
    const url = `/users/initiate-payment`;
    const res = await axiosInstance.post(url, payload, {
      headers: {
        ...authHeader(token),
        'Content-Type': 'text/plain',
      },
    });
    return res.data;
  } catch (err: any) {
    // ⭐ UPDATED: normalized error + correct log
    if (err?.response) {
      const data = err.response.data ?? {};

      //console.error("initiatePaymentExistingCard API error →", data);

      return {
        error: true,
        message:
          (data && data.message) ||
          err.message ||
          "Failed to initiate payment (existing card)",
        responseData: data,
      };
    }

    throw new Error(err?.message || "Failed to initiate payment (existing card)");
  }
}

/**
 * Save card details to user's wallet
 * payload example:
 * {
 *   "brand": "Mastercard",
 *   "cardHolder": "sumit chatterjee",
 *   "cardNumber": "5555555555554444",
 *   "cvv": "123",
 *   "expiry": "11/29",
 *   "expiryMonth": "11",
 *   "expiryYear": "2029",
 *   "transactionRef": "TXN00092",
 *   "transactionType": "1"
 * }
 */
export type SaveCardDetailsPayload = {
  brand: string;
  cardHolder: string;
  cardNumber: string;
  cvv: string;
  expiry: string;
  expiryMonth: string;
  expiryYear: string;
  transactionRef: string;
  transactionType: string | number;
};

export async function saveCardDetails(
  token: string | undefined,
  payload: SaveCardDetailsPayload
) {
  try {
    // Use the same pattern as other API calls - axiosInstance already has baseURL configured
    const url = `/users/save-card-details`;
    
    const res = await axiosInstance.post(url, payload, {
      headers: {
        ...authHeader(token),
        'Content-Type': 'application/json',
      },
    });
    
    return {
      error: false,
      data: res.data,
      message: res.data?.message || "Card saved successfully",
    };
  } catch (err: any) {
    if (err?.response) {
      const data = err.response.data ?? {};
      
      //console.error("saveCardDetails API error →", data);
      
      return {
        error: true,
        message:
          (data && data.message) ||
          err.message ||
          "Failed to save card details",
        responseData: data,
      };
    }
    
    throw new Error(err?.message || "Failed to save card details");
  }
}

/**
 * Delete a card from user's wallet
 * payload example:
 * {
 *   "cardId": "18085757"
 * }
 */
export type DeleteCardPayload = {
  cardId: string;
};

export async function deleteCard(
  token: string | undefined,
  payload: DeleteCardPayload
) {
  try {
    const url = process.env.NEXT_PUBLIC_ADMIN_API_URL + "v1/users/delete-card";
    
    const res = await axios.post(
      url,
      payload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
          'Content-Type': 'application/json',
        },
      }
    );
    
    return {
      error: false,
      data: res.data,
      message: res.data?.message || "Card deleted successfully",
    };
  } catch (err: any) {
    if (err?.response) {
      const data = err.response.data ?? {};
      
      return {
        error: true,
        message:
          (data && data.message) ||
          err.message ||
          "Failed to delete card",
        responseData: data,
      };
    }
    
    throw new Error(err?.message || "Failed to delete card");
  }
}

