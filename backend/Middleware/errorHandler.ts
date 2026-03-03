import { getErrorMessage } from '../Utils/util';

const errorHandler = (err: any, req: any, res: any, next: any) => {
    console.error(err.stack); // Log the error stack trace for debugging

    // Set the response status code and send a JSON response
    res.status(500).json({
        status: '500',
        msg: getErrorMessage(err),
        error: err.message || 'An unexpected error occurred'
    });
}

export default errorHandler;
// This middleware function handles errors in the application.