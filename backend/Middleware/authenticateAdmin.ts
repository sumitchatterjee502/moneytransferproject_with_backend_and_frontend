import jwt from "jsonwebtoken";
import { Request, Response, NextFunction } from "express";
import UserRegistration from "../App/model/UserRegistration";
import { AesDecryption, blacklistedTokens } from "../Utils/util";
import { response } from "../Helpers/response";

// Middleware that supports both Admin & Operator
export const AuthenticateAdminOrOperator = (allowedRoles: string[]) => {
    return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        try {
            const authHeader = req.headers.authorization;

            if (!authHeader || !authHeader.startsWith("Bearer ")) {
                response(req, res, [], "No token provided", 401);
                return;
            }

            const token = authHeader.split(" ")[1];

            if (blacklistedTokens.has(token)) {
                response(req, res, [], "Expired authorization token.", 401);
                return;
            }

            const decoded: any = jwt.verify(
                token,
                process.env.JWT_SECRET_KEY || "default-secret"
            );

            const decryptedUserId = AesDecryption(decoded.userId);

            const user = await UserRegistration.findOne({
                where: {
                    userId: decryptedUserId,
                    isuseractive: 1,
                },
                attributes: ["id", "userId", "username", "email", "usertype"],
            });

            if (!user) {
                response(req, res, [], "User not found or inactive", 403);
                return;
            }

            const role: string = String(user.get("usertype"));

            if (!allowedRoles.includes(role)) {
                response(req, res, [], "Access denied: insufficient permissions", 403);
                return;
            }
            
            (req as any).authUser = user;

            next();
        } catch (error) {
            console.error("Authentication error:", error);
            response(req, res, [error], "Session Expired", 401);
        }
    };
};
