import * as cheerio from 'cheerio';

const validatePassword = (password: any) => {   
  const regex = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

  return regex.test(password);
};
const validateDOB = (dob: any) => {
    if (!dob || typeof dob !== 'string') return false;
    // Match YYYY-MM-DD format
    const regex = /^(19|20)\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/;
    if (!regex.test(dob)) return false;

    // Further check for valid date (e.g., not 2025-02-30)
    const [year, month, day] = dob.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    // Check if date object matches input (handles invalid dates)
    return (
        date.getFullYear() === year &&
        date.getMonth() === month - 1 &&
        date.getDate() === day
    );
};

const stripHtmlTags = (input: any)=> {
  const $ = cheerio.load(input);
  return $.text(); // returns only the text content
}

//Valid User name or last name
const validName = (name: any)=>{
    const regex = /^[A-Za-z][A-Za-z\s'-]{1,49}$/;
    return regex.test(name);
}

const validEmail = (email: any)=>{
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
}

const alphaNumeric = (input: any)=>{
    const regex = /^[A-Za-z0-9]+$/;
    return regex.test(input);
}

const isOnlyNumeric = (input: any)=> {
   
    if (!input || typeof input !== 'number') return { valid: false, sanitized: '' };
    
    const sanitized = String(input);
    const isValid = /^[0-9]+$/.test(sanitized) && sanitized.length > 0;

    return {
        valid: isValid,
        sanitized
    };
}

const sanitizeAndValidateName = (name: any) => {
    if (!name || typeof name !== 'string') return { valid: false, sanitized: '' };

    // Step 1: Trim whitespace
    let sanitized = name.trim();

    // Step 2: Remove unwanted characters (anything except letters, spaces, hyphens, apostrophes)
    //sanitized = sanitized.replace(/<[^>]*>/g, '');
    sanitized = stripHtmlTags(sanitized);
    sanitized = sanitized.replace(/[^A-Za-z\s'-]/g, '');

    // Step 3: Collapse multiple spaces
    sanitized = sanitized.replace(/\s+/g, ' ');
    sanitized = sanitized.trim()

    // Step 4: Validate using regex
    const isValid = validName(sanitized);

    return {
        valid: isValid,
        sanitized
    };
};

const sanitizeAlphaNumeric = (input: any)=>{
    if (!input || typeof input !== 'string') return { valid: false, sanitized: '' };

    // Step 2: Remove unwanted characters (anything except letters, spaces, hyphens, apostrophes)
    //sanitized = sanitized.replace(/<[^>]*>/g, '');
    var sanitized = stripHtmlTags(input);
    sanitized = sanitized.trim();
    
    // Step 4: Validate using regex
    const isValid = alphaNumeric(sanitized);

    return {
        valid: isValid,
        sanitized
    };
}

const validateAmount = (amount: any) => {
    // Accepts string or number, must be a positive number (integer or decimal), not zero, no letters
    if (typeof amount === 'string') {
        amount = amount.trim();
        if (amount === '') return false;
        // Allow only digits and at most one decimal point
        if (!/^\d+(\.\d{1,2})?$/.test(amount)) return false;
        const num = parseFloat(amount);
        if (isNaN(num) || num <= 0) return false;
        return true;
    }
    if (typeof amount === 'number') {
        if (!isFinite(amount) || amount <= 0) return false;
        return true;
    }
    return false;
};


export {
    validatePassword,
    validName,
    validEmail,
    sanitizeAndValidateName,
    sanitizeAlphaNumeric,
    stripHtmlTags,
    isOnlyNumeric,
    validateDOB,
    validateAmount
}