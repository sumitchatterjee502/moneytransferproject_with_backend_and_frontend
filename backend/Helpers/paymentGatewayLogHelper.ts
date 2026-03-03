import { Sequelize } from "sequelize";
import fs from "fs/promises";
import UserRegistration from "../App/model/UserRegistration";

type Jsonish = null | boolean | number | string | Jsonish[] | { [k: string]: Jsonish };

const SENSITIVE_KEYS = new Set([
  "cvv",
  "cvc",
  "cardcvv",
  "securitycode",
  "pin",
  "password",
  "passcode",
  "otp",
  "secret",
  "token",
  "authtoken",
  "authorization",
  "api-key",
  "apikey",
  "x-api-key",
  "clientsecret",
  "privatekey",
]);

function maskTokenLike(value: string): string {
  const v = value.trim();
  if (v.length <= 8) return "***";
  return `${v.slice(0, 4)}***${v.slice(-4)}`;
}

function maskCardLike(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.length < 12) return "***";
  const last4 = digits.slice(-4);
  return `**** **** **** ${last4}`;
}

function maskByKey(key: string, value: Jsonish): Jsonish {
  if (typeof value !== "string") return "***";

  const k = key.toLowerCase();
  if (k.includes("cvv") || k.includes("cvc") || k.includes("pin") || k.includes("otp") || k.includes("password")) {
    return "***";
  }
  if (k.includes("card") && k.includes("number")) return maskCardLike(value);
  if (k.includes("pan")) return maskCardLike(value);
  if (k.includes("authorization") || k.includes("token") || k.includes("secret") || k.includes("key")) return maskTokenLike(value);

  return "***";
}

/**
 * Deeply masks common sensitive fields in a request/response payload before logging to DB.
 * - Masks headers like Authorization/AuthToken
 * - Masks CVV/CVC in payload.customFields[] when name === 'cvv'/'cvc'
 * - Masks generic sensitive keys recursively (token, password, pin, otp, etc.)
 */
export function maskSensitiveForLogs(input: any): any {
  const seen = new WeakMap<object, any>();

  const walk = (val: any, parentKey?: string): any => {
    if (val === null || val === undefined) return val;

    if (typeof val === "string" || typeof val === "number" || typeof val === "boolean") {
      if (parentKey && SENSITIVE_KEYS.has(parentKey.toLowerCase())) {
        return maskByKey(parentKey, String(val));
      }
      return val;
    }

    if (Array.isArray(val)) {
      return val.map((v) => walk(v));
    }

    if (typeof val === "object") {
      if (seen.has(val)) return seen.get(val);
      const out: Record<string, any> = {};
      seen.set(val, out);

      for (const [k, v] of Object.entries(val)) {
        // Special-case: Veneka style customFields [{ name, value }]
        if (k === "customFields" && Array.isArray(v)) {
          out[k] = v.map((item: any) => {
            if (item && typeof item === "object") {
              const name = String((item as any).name ?? "").toLowerCase();
              if (name === "cvv" || name === "cvc") {
                return { ...(item as any), value: "***" };
              }
              if (SENSITIVE_KEYS.has(name)) {
                return { ...(item as any), value: "***" };
              }
            }
            return walk(item);
          });
          continue;
        }

        // Mask known sensitive keys directly
        if (SENSITIVE_KEYS.has(k.toLowerCase())) {
          out[k] = maskByKey(k, v as any);
          continue;
        }

        // Mask card number-ish keys
        if (typeof v === "string") {
          const kl = k.toLowerCase();
          if (kl.includes("cardnumber") || (kl.includes("card") && kl.includes("number")) || kl === "pan") {
            out[k] = maskCardLike(v);
            continue;
          }
        }

        out[k] = walk(v, k);
      }
      return out;
    }

    return val;
  };

  try {
    return walk(input);
  } catch {
    // Never break business logic due to logging
    return input;
  }
}

export async function insertPaymentGatewayLog({
  userId,
  transactionRef,
  transactionStatus,
  username,
  endpoint,
  requestPayload,
  responsePayload,
  statusCode,
}: {
  userId: string;
  transactionRef?: string;
  transactionStatus?: string;
  username?: string;
  endpoint: string;
  requestPayload: any;
  responsePayload: any;
  statusCode?: number;
}) {
  try {
    const sequelize: Sequelize | undefined = (UserRegistration as any).sequelize;
    const maskedRequestPayload = maskSensitiveForLogs(requestPayload);
    const maskedResponsePayload = maskSensitiveForLogs(responsePayload);
    const data = {
      userId: String(userId),
      transactionRef: transactionRef ?? null,
      transactionStatus: transactionStatus ?? null,
      username: username ?? null,
      endpoint,
      requestPayload: JSON.stringify(maskedRequestPayload),
      responsePayload: JSON.stringify(maskedResponsePayload),
      statusCode: statusCode ?? 0,
      createdAt: new Date(),
    };

    if (sequelize) {
      const sql = `
        INSERT INTO payment_gateway_logs
        (user_id, transactionRef, transactionStatus, username, endpoint, request_payload, response_payload, status_code, created_at)
        VALUES (:userId, :transactionRef, :transactionStatus, :username, :endpoint, :requestPayload, :responsePayload, :statusCode, :createdAt)
      `;
      await sequelize.query(sql, { replacements: data });
    } else {
      const logLine = JSON.stringify({ when: data.createdAt, ...data }) + "\n";
      await fs.appendFile("/tmp/payment_gateway_logs.jsonl", logLine);
    }
  } catch (err: any) {
    console.error("❌ Error inserting payment log:", err.message ?? err);
  }
}

export async function getPaymentGatewayLogs(userId?: string) {
  try {
    const sequelize: Sequelize | undefined = (UserRegistration as any).sequelize;
    if (sequelize) {
      const sql = `
        SELECT * FROM payment_gateway_logs
        ${userId ? "WHERE user_id = :userId" : ""}
        ORDER BY created_at DESC
        LIMIT 100
      `;
      const [results] = await sequelize.query(sql, {
        replacements: userId ? { userId } : {},
      });
      return results;
    } else {
      return [];
    }
  } catch (err: any) {
    console.error("❌ Error fetching payment logs:", err.message ?? err);
    return [];
  }
}
