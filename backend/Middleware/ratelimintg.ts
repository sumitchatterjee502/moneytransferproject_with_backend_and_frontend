import { Request, Response, NextFunction } from "express";
import { response } from "../Helpers/response";

interface RateLimitStore {
    count: number;
    resetTime: number;
    violations: number; // Track number of times limit was exceeded
    blockedUntil?: number; // Timestamp when block expires
}

interface RateLimitOptions {
    windowMs: number; // Time window in milliseconds
    maxRequests: number; // Maximum number of requests per window
    message?: string; // Custom error message
    skipSuccessfulRequests?: boolean; // Don't count successful requests
    skipFailedRequests?: boolean; // Don't count failed requests
    blockDurationMs?: number; // Duration to block IP after violations (default: 15 minutes)
    maxViolations?: number; // Number of violations before blocking (default: 3)
    progressiveBlock?: boolean; // Increase block duration with each violation
}

// In-memory store for rate limiting
const rateLimitStore = new Map<string, RateLimitStore>();

// Blocked IPs store (separate for easier management)
const blockedIPs = new Map<string, number>(); // IP -> unblock timestamp

// Cleanup old entries every 5 minutes to prevent memory leaks
setInterval(() => {
    const now = Date.now();
    for (const [key, value] of rateLimitStore.entries()) {
        if (value.resetTime < now && (!value.blockedUntil || value.blockedUntil < now)) {
            rateLimitStore.delete(key);
        } else if (value.blockedUntil && value.blockedUntil < now) {
            // Keep entry but remove block
            value.blockedUntil = undefined;
        }
    }
    // Cleanup blocked IPs
    for (const [ip, unblockTime] of blockedIPs.entries()) {
        if (unblockTime < now) {
            blockedIPs.delete(ip);
        }
    }
}, 5 * 60 * 1000);

/**
 * Get the client identifier (IP address) from the request
 */
const getClientIdentifier = (req: Request): string => {
    // Check for forwarded IP (when behind proxy/load balancer)
    const forwarded = req.headers["x-forwarded-for"];
    if (forwarded) {
        const ips = Array.isArray(forwarded) ? forwarded[0] : forwarded;
        return ips.split(",")[0].trim();
    }
    
    // Check for real IP header
    const realIp = req.headers["x-real-ip"];
    if (realIp) {
        return Array.isArray(realIp) ? realIp[0] : realIp;
    }
    
    // Fallback to connection remote address
    return req.socket.remoteAddress || req.ip || "unknown";
};

/**
 * Rate limiting middleware factory
 * 
 * @param options - Rate limiting configuration options
 * @returns Express middleware function
 * 
 * @example
 * // Basic usage: 100 requests per 15 minutes
 * const rateLimiter = rateLimit({ windowMs: 15 * 60 * 1000, maxRequests: 100 });
 * app.use('/api/', rateLimiter);
 * 
 * @example
 * // Strict rate limit: 10 requests per minute
 * const strictLimiter = rateLimit({ windowMs: 60 * 1000, maxRequests: 10 });
 * app.post('/api/login', strictLimiter, loginHandler);
 */
export const rateLimit = (options: RateLimitOptions) => {
    const {
        windowMs,
        maxRequests,
        message = "Too many requests, please try again later",
        skipSuccessfulRequests = false,
        skipFailedRequests = false,
        blockDurationMs = 15 * 60 * 1000, // Default: 15 minutes
        maxViolations = 3, // Default: block after 3 violations
        progressiveBlock = true, // Default: increase block duration
    } = options;

    return (req: Request, res: Response, next: NextFunction): void => {
        const clientId = getClientIdentifier(req);
        console.log("clientId", clientId);
        
        const now = Date.now();
        
        // Check if IP is currently blocked
        const blockedUntil = blockedIPs.get(clientId);
        if (blockedUntil && blockedUntil > now) {
            const retryAfter = Math.ceil((blockedUntil - now) / 1000);
            res.setHeader("Retry-After", retryAfter.toString());
            res.setHeader("X-RateLimit-Blocked", "true");
            res.setHeader("X-RateLimit-Unblock-At", new Date(blockedUntil).toISOString());
            
            response(
                req,
                res,
                [],
                `IP address is temporarily blocked due to excessive requests. Please try again after ${Math.ceil(retryAfter / 60)} minutes.`,
                429
            );
            return;
        }
        
        // Get or create rate limit entry for this client
        let clientLimit = rateLimitStore.get(clientId);
        
        // If no entry exists or the window has expired, create/reset
        if (!clientLimit || clientLimit.resetTime < now) {
            clientLimit = {
                count: 0,
                resetTime: now + windowMs,
                violations: clientLimit?.violations || 0, // Preserve violation count
                blockedUntil: clientLimit?.blockedUntil,
            };
            rateLimitStore.set(clientId, clientLimit);
        }
        
        // Check if client is still blocked (from previous window)
        if (clientLimit.blockedUntil && clientLimit.blockedUntil > now) {
            const retryAfter = Math.ceil((clientLimit.blockedUntil - now) / 1000);
            res.setHeader("Retry-After", retryAfter.toString());
            res.setHeader("X-RateLimit-Blocked", "true");
            res.setHeader("X-RateLimit-Unblock-At", new Date(clientLimit.blockedUntil).toISOString());
            
            response(
                req,
                res,
                [],
                `IP address is temporarily blocked due to excessive requests. Please try again after ${Math.ceil(retryAfter / 60)} minutes.`,
                429
            );
            return;
        }
        
        // Increment request count
        clientLimit.count++;
        
        // Check if limit exceeded
        if (clientLimit.count > maxRequests) {
            // Increment violation count
            clientLimit.violations++;
            
            // Check if we should block this IP
            if (clientLimit.violations >= maxViolations) {
                // Calculate block duration (progressive if enabled)
                const blockDuration = progressiveBlock 
                    ? blockDurationMs * Math.pow(2, clientLimit.violations - maxViolations)
                    : blockDurationMs;
                
                const blockUntil = now + blockDuration;
                clientLimit.blockedUntil = blockUntil;
                blockedIPs.set(clientId, blockUntil);
                
                const retryAfter = Math.ceil(blockDuration / 1000);
                res.setHeader("X-RateLimit-Limit", maxRequests.toString());
                res.setHeader("X-RateLimit-Remaining", "0");
                res.setHeader("X-RateLimit-Reset", new Date(clientLimit.resetTime).toISOString());
                res.setHeader("Retry-After", retryAfter.toString());
                res.setHeader("X-RateLimit-Blocked", "true");
                res.setHeader("X-RateLimit-Violations", clientLimit.violations.toString());
                res.setHeader("X-RateLimit-Unblock-At", new Date(blockUntil).toISOString());
                
                response(
                    req,
                    res,
                    [],
                    `IP address has been temporarily blocked due to repeated rate limit violations. Please try again after ${Math.ceil(blockDuration / 60000)} minutes.`,
                    429
                );
                return;
            }
            
            const retryAfter = Math.ceil((clientLimit.resetTime - now) / 1000);
            
            // Set rate limit headers
            res.setHeader("X-RateLimit-Limit", maxRequests.toString());
            res.setHeader("X-RateLimit-Remaining", "0");
            res.setHeader("X-RateLimit-Reset", new Date(clientLimit.resetTime).toISOString());
            res.setHeader("Retry-After", retryAfter.toString());
            res.setHeader("X-RateLimit-Violations", clientLimit.violations.toString());
            res.setHeader("X-RateLimit-Warning", `Warning: ${maxViolations - clientLimit.violations} violation(s) remaining before IP block`);
            
            response(
                req,
                res,
                [],
                message,
                429
            );
            return;
        }
        
        // Reset violations if client stays within limit for a full window
        // This happens when window resets and count is 0
        if (clientLimit.count === 1 && clientLimit.violations > 0) {
            // Give a grace period - reset violations after 2 clean windows
            // For now, we'll reduce violations gradually
            if (clientLimit.violations > 0) {
                clientLimit.violations = Math.max(0, clientLimit.violations - 1);
            }
        }
        
        // Set rate limit headers for successful requests
        const remaining = Math.max(0, maxRequests - clientLimit.count);
        res.setHeader("X-RateLimit-Limit", maxRequests.toString());
        res.setHeader("X-RateLimit-Remaining", remaining.toString());
        res.setHeader("X-RateLimit-Reset", new Date(clientLimit.resetTime).toISOString());
        if (clientLimit.violations > 0) {
            res.setHeader("X-RateLimit-Violations", clientLimit.violations.toString());
        }
        
        // Track response status if needed
        if (skipSuccessfulRequests || skipFailedRequests) {
            const originalSend = res.send;
            res.send = function (body: any) {
                const statusCode = res.statusCode;
                
                // Decrement count if we should skip this request
                if (skipSuccessfulRequests && statusCode < 400 && clientLimit) {
                    clientLimit.count = Math.max(0, clientLimit.count - 1);
                }
                if (skipFailedRequests && statusCode >= 400 && clientLimit) {
                    clientLimit.count = Math.max(0, clientLimit.count - 1);
                }
                
                return originalSend.call(this, body);
            };
        }
        
        next();
    };
};

/**
 * Pre-configured rate limiters for common use cases
 */
export const rateLimiters = {
    // Strict: 50 requests per minute (for sensitive endpoints like login)
    // Blocks after 3 violations for 15 minutes (progressive)
    strict: rateLimit({
        windowMs: 60 * 1000,
        maxRequests: 50,
        message: "Too many requests. Please wait a minute before trying again.",
        blockDurationMs: 15 * 60 * 1000, // 15 minutes
        maxViolations: 3,
        progressiveBlock: true,
    }),
    
    // Standard: 100 requests per 15 minutes (for general API endpoints)
    // Blocks after 5 violations for 30 minutes (progressive)
    standard: rateLimit({
        windowMs: 15 * 60 * 1000,
        maxRequests: 100,
        message: "Too many requests, please try again later",
        blockDurationMs: 30 * 60 * 1000, // 30 minutes
        maxViolations: 5,
        progressiveBlock: true,
    }),
    
    // Lenient: 1000 requests per hour (for public endpoints)
    // Blocks after 10 violations for 1 hour (progressive)
    lenient: rateLimit({
        windowMs: 60 * 60 * 1000,
        maxRequests: 1000,
        message: "Rate limit exceeded. Please try again later",
        blockDurationMs: 60 * 60 * 1000, // 1 hour
        maxViolations: 10,
        progressiveBlock: true,
    }),
    
    // Very strict: 10 requests per minute (for password reset, etc.)
    // Blocks after 2 violations for 30 minutes (progressive)
    veryStrict: rateLimit({
        windowMs: 60 * 1000,
        maxRequests: 10,
        message: "Too many attempts. Please wait before trying again.",
        blockDurationMs: 30 * 60 * 1000, // 30 minutes
        maxViolations: 2,
        progressiveBlock: true,
    }),
};

/**
 * Reset rate limit for a specific client (useful for testing or admin actions)
 */
export const resetRateLimit = (clientId: string): void => {
    rateLimitStore.delete(clientId);
    blockedIPs.delete(clientId);
};

/**
 * Get current rate limit status for a client
 */
export const getRateLimitStatus = (clientId: string): RateLimitStore | null => {
    return rateLimitStore.get(clientId) || null;
};

/**
 * Manually block an IP address for a specified duration
 * @param clientId - IP address to block
 * @param durationMs - Duration to block in milliseconds (default: 1 hour)
 */
export const blockIP = (clientId: string, durationMs: number = 60 * 60 * 1000): void => {
    const blockUntil = Date.now() + durationMs;
    blockedIPs.set(clientId, blockUntil);
    
    // Also update rate limit store if exists
    const clientLimit = rateLimitStore.get(clientId);
    if (clientLimit) {
        clientLimit.blockedUntil = blockUntil;
        clientLimit.violations = 999; // Mark as heavily violated
    } else {
        rateLimitStore.set(clientId, {
            count: 0,
            resetTime: Date.now() + 60 * 1000,
            violations: 999,
            blockedUntil: blockUntil,
        });
    }
};

/**
 * Manually unblock an IP address
 * @param clientId - IP address to unblock
 */
export const unblockIP = (clientId: string): void => {
    blockedIPs.delete(clientId);
    const clientLimit = rateLimitStore.get(clientId);
    if (clientLimit) {
        clientLimit.blockedUntil = undefined;
        clientLimit.violations = 0; // Reset violations
    }
};

/**
 * Check if an IP is currently blocked
 * @param clientId - IP address to check
 * @returns true if IP is blocked, false otherwise
 */
export const isIPBlocked = (clientId: string): boolean => {
    const blockedUntil = blockedIPs.get(clientId);
    if (blockedUntil && blockedUntil > Date.now()) {
        return true;
    }
    const clientLimit = rateLimitStore.get(clientId);
    return !!(clientLimit?.blockedUntil && clientLimit.blockedUntil > Date.now());
};

/**
 * Get list of all currently blocked IPs
 * @returns Array of blocked IP addresses with their unblock timestamps
 */
export const getBlockedIPs = (): Array<{ ip: string; unblockAt: Date }> => {
    const now = Date.now();
    const blocked: Array<{ ip: string; unblockAt: Date }> = [];
    
    for (const [ip, unblockTime] of blockedIPs.entries()) {
        if (unblockTime > now) {
            blocked.push({ ip, unblockAt: new Date(unblockTime) });
        }
    }
    
    return blocked;
};

