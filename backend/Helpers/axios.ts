import axiosInstance from 'axios';

// Create first axios instance for BASE_URL_1
const axiosBase1 = axiosInstance.create({
    baseURL: process.env.BASE_URL || 'http://localhost:3000',
    timeout: 60000,
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        // 'X-Api-Key': process.env.APITOKEN
    }
});

// Create second axios instance for BASE_URL_2
const axiosBase2 = axiosInstance.create({
    baseURL: process.env.HOT_REACHERGE_API_URL || 'http://localhost:4000',
    timeout: 60000,
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        // 'X-Api-Key': process.env.APITOKEN
    }
});

const axiosBase3 = axiosInstance.create({
    baseURL: process.env.ZEEPAY_API_URL || "https://test.digitaltermination.com/",
    timeout: 60000,
    // headers: {
    //     'Content-Type': 'application/json',
    //     'Accept': 'application/json',
    //     // 'X-Api-Key': process.env.APITOKEN
    // }
});

// Export both instances for use in other files
export { axiosBase1, axiosBase2, axiosBase3 };