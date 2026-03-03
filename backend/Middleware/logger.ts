import ApiLog from "../App/model/ApiLogModel";
import { AesDecryption } from "../Utils/util";

/**
 * Middleware to log API requests and responses.
 *
 * This middleware intercepts all incoming HTTP requests and outgoing responses.
 * It captures the request method, URL, headers, body, and the response body and status code.
 * The captured data is then stored in the ApiLog database model for auditing and debugging purposes.
 *
 * How it works:
 * - Overrides the res.send method to capture the response body.
 * - Listens for the 'finish' event on the response to ensure the response has been sent.
 * - On 'finish', logs the request and response details to the database.
 * - Handles any logging errors gracefully by printing to the console.
 *
 * @param {any} req - The Express request object.
 * @param {any} res - The Express response object.
 * @param {any} next - The next middleware function in the stack.
 */
const logMiddleware = async (req: any, res: any, next: any) => {    
    let originalSend: any = res.send;
    let responseBody: any;

    res.send = function (body: any) {
        responseBody = body;
        originalSend.call(this, body);
    };

    res.on('finish', async () => {
        try {
            let finalUserId:any = req.body?.userId ? AesDecryption(req.body?.userId) as string : 0;

            await ApiLog.create({
                method: req.method,
                url: req.originalUrl,
                headers: req.headers,
                body: req.body,
                userId: finalUserId,
                response: tryParseJSON(responseBody),
                statusCode: res.statusCode,
            });
        } catch (err) {
            console.error('Logging failed:', err);
        }
    });

    next();
};

/**
 * Attempts to parse a JSON string into an object.
 * 
 * If the input is a string, it tries to parse it as JSON. If parsing fails,
 * or if the input is not a string, it returns the input as-is.
 * This is useful for safely handling cases where the response body
 * may be a stringified JSON or already an object.
 *
 * @param {any} json - The value to attempt to parse.
 * @returns {any} - The parsed object if successful, otherwise the original input.
 */
const tryParseJSON = (json: any) => {
    try {
        return typeof json === 'string' ? JSON.parse(json) : json;
    } catch {
        return json;
    }
}

export default logMiddleware;