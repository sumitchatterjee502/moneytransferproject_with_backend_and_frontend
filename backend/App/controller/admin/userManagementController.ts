import { Op } from 'sequelize';
import UserRegistration from '../../model/UserRegistration';
import UserLoginModel from '../../model/UserLoginModel';
import { PasswordHash } from '../../../Utils/util';
import { response } from '../../../Helpers/response';
import { sendOTPEmail } from "../../../Helpers/sendEmail";
import { Parser as Json2CsvParser } from "json2csv";
import Transaction from "../../model/Transaction";
import TransactionHistoryModel from "../../model/TransactionHistoryModel";


// helper function for strong password
const generateStrongPassword = (len = 12): string => {
  const lowers = 'abcdefghijklmnopqrstuvwxyz';
  const uppers = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const numbers = '0123456789';
  const specials = '@#$%';
  const all = lowers + uppers + numbers + specials;

  const pick = (set: string) => set[Math.floor(Math.random() * set.length)];

  const req = [pick(lowers), pick(uppers), pick(numbers), pick(specials)];
  const rest: string[] = [];
  for (let i = 0; i < Math.max(0, len - req.length); i++) {
    rest.push(pick(all));
  }

  // shuffle
  const combined = [...req, ...rest];
  for (let i = combined.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [combined[i], combined[j]] = [combined[j], combined[i]];
  }
  return combined.join('');
};


import {
  validatePassword,
  sanitizeAndValidateName,
  validEmail,
  isOnlyNumeric
} from '../../../Helpers/inputValidatior';

const generateUniqueUserId = async () => {
  let userId = '';
  let unique = false;
  while (!unique) {
    const random = Math.floor(10000 + Math.random() * 90000);
    userId = `u-${random}`;
    const existingUser = await UserRegistration.findOne({ where: { userId } });
    if (!existingUser) unique = true;
  }
  return userId;
};

// List Of User 
export const listUsers = async (req: any, res: any): Promise<any> => {
  try {
    const {
      page = 1,
      limit = 10,
      keyword,
      status
    } = req.body || {};

    const pageNum = parseInt(page as string, 10) || 1;
    const limitNum = parseInt(limit as string, 10) || 10;
    const offset = (pageNum - 1) * limitNum;

    // usertype = USER
    const where: any = {
      usertype: 'USER'
    };

    // status filter
    const normalizedStatus = String(status).toLowerCase();
    if (normalizedStatus === 'active' || normalizedStatus === '1') {
      where.isuseractive = 1;
    } else if (normalizedStatus === 'inactive' || normalizedStatus === '0') {
      where.isuseractive = 0;
    }

    // email mobile and username wise search
    if (keyword) {
      where[Op.or] = [
        { email: { [Op.like]: `%${keyword}%` } },
        { mobile: { [Op.like]: `%${keyword}%` } },
        { username: { [Op.like]: `%${keyword}%` } }
      ];
    }

    const totalUsers = await UserRegistration.count({ where });

    const users = await UserRegistration.findAll({
      where,
      limit: limitNum,
      offset,
      order: [['createdAt', 'DESC']],
      include: [{
        model: UserLoginModel,
        as: 'loginDetails',
        attributes: ['isloginactive'],
        required: false
      }],
      attributes: [
        'id',
        'username',
        'email',
        'mobile',
        'userId',
        'usertype',
        'isemailverified',
        'isuseractive',
        'createdAt'
      ]
    });

    const responseData = users.map(user => {
      const login = user.get('loginDetails') as any;
      return {
        id: user.get('id'),
        userId: user.get('userId'),
        username: user.get('username'),
        email: user.get('email'),
        mobile: user.get('mobile'),
        usertype: user.get('usertype'),
        isemailverified: user.get('isemailverified'),
        isuseractive: user.get('isuseractive'),
        isloginactive: login?.isloginactive || 0,
        createdAt: user.get('createdAt')
      };
    });

    return response(req, res, {
      total: totalUsers,
      page: pageNum,
      perPage: limitNum,
      users: responseData
    }, 'User list fetched successfully', 200);
  } catch (err) {
    console.error('Error listing users:', err);
    return response(req, res, [err], 'Internal server error', 500);
  }
};

// // Create User (customer)
// export const createUser = async (req: any, res: any): Promise<any> => {
//     try {
//         if (!req.body || Object.keys(req.body).length === 0) {
//             return response(req, res, [], 'Request body is required', 400);
//         }
//         const {
//             firstName,
//             lastName,
//             email,
//             mobile,
//             password,
//             countryCode,
//             dob,
//             addressone,
//             addresstwo,
//             city,
//             country,
//             postalCode
//         } = req.body;

//         if (!firstName || !sanitizeAndValidateName(firstName)) {
//             return response(req, res, [], 'Valid First Name is required', 400);
//         }
//         if (!lastName || !sanitizeAndValidateName(lastName)) {
//             return response(req, res, [], 'Valid Last Name is required', 400);
//         }

//         if (!email || !validEmail(email)) {
//             return response(req, res, [], 'Valid Email is required', 400);
//         }

//         if (!mobile || typeof mobile !== 'string' || !mobile.startsWith('0') || !isOnlyNumeric(parseInt(mobile))) {
//             return response(req, res, [], 'Mobile must be numeric and start with 0', 400);
//         }

//         if (!countryCode) {
//             return response(req, res, [], 'Country code is required', 400);
//         }

//         if (!password || !validatePassword(password)) {
//             return response(
//                 req,
//                 res,
//                 [],
//                 'Password must include letters, numbers, and special characters',
//                 400
//             );
//         }

//         const sanitizedFirstName = sanitizeAndValidateName(firstName).sanitized;
//         const sanitizedLastName = sanitizeAndValidateName(lastName).sanitized;

//         const existing = await UserRegistration.findOne({ where: { email }, attributes: ['id'] });
//         if (existing) {
//             return response(req, res, [], 'Email already exists', 400);
//         }

//         const hashPwd = await PasswordHash(password);
//         const userId = await generateUniqueUserId();
//         const username = `${sanitizedFirstName} ${sanitizedLastName}`;

//         const newUser = await UserRegistration.create({
//             username,
//             firstname: sanitizedFirstName,
//             lastname: sanitizedLastName,
//             email,
//             mobile,
//             countryCode,
//             userId,
//             usertype: 'USER',
//             isuseractive: 1,
//             isemailverified: 1,
//             profile_complete_status: 0,
//             dob,
//             addressone,
//             addresstwo,
//             city,
//             country,
//             postalcode: postalCode
//         });

//         const requiredFields = ['email', 'mobile', 'dob', 'addressone', 'city', 'country', 'postalcode'];
//         const isProfileComplete = requiredFields.every((field) => !!(newUser as any)[field]);

//         if (isProfileComplete) {
//             await UserRegistration.update(
//                 { profile_complete_status: 1 },
//                 { where: { userId } }
//             );
//         }

//         await UserLoginModel.create({
//             userId: newUser.get('id'),
//             email,
//             passwordhash: hashPwd,
//             isloginactive: 1
//         });

//         return response(req, res, [{ userId }], 'User created successfully by admin', 201);
//     } catch (err) {
//         console.error(' user creation error:', err);
//         return response(req, res, [err], 'Internal server error', 500);
//     }
// };

export const createUser = async (req: any, res: any): Promise<any> => {
  try {
    if (!req.body || Object.keys(req.body).length === 0) {
      return response(req, res, [], "Request body is required", 400);
    }

    const {
      firstName,
      lastName,
      email,
      mobile,
      countryCode,
      dob,
      addressone,
      addresstwo,
      city,
      country,
      postalCode
    } = req.body;

    if (!firstName || !sanitizeAndValidateName(firstName)) {
      return response(req, res, [], "Valid First Name is required", 400);
    }
    if (!lastName || !sanitizeAndValidateName(lastName)) {
      return response(req, res, [], "Valid Last Name is required", 400);
    }

    if (!email || !validEmail(email)) {
      return response(req, res, [], "Valid Email is required", 400);
    }

    // if (!mobile || typeof mobile !== "string" || !mobile.startsWith("0") || !isOnlyNumeric(parseInt(mobile))) {
    //   return response(req, res, [], "Mobile must be numeric and start with 0", 400);
    // }

    if (!countryCode) {
      return response(req, res, [], "Country code is required", 400);
    }

    // Check existing email
    const existing = await UserRegistration.findOne({ where: { email }, attributes: ["id"] });
    if (existing) {
      return response(req, res, [], "Email already exists", 400);
    }

    const sanitizedFirstName = sanitizeAndValidateName(firstName).sanitized;
    const sanitizedLastName = sanitizeAndValidateName(lastName).sanitized;

    // generate password
    const plainPassword = generateStrongPassword(12);
    const hashPwd = await PasswordHash(plainPassword);

    const userId = await generateUniqueUserId();
    const username = `${sanitizedFirstName} ${sanitizedLastName}`;

    const newUser = await UserRegistration.create({
      username,
      firstname: sanitizedFirstName,
      lastname: sanitizedLastName,
      email,
      mobile,
      countryCode,
      userId,
      usertype: "USER",
      isuseractive: 1,
      isemailverified: 1,
      profile_complete_status: 0,
      dob,
      addressone,
      addresstwo,
      city,
      country,
      postalcode: postalCode
    });

    await UserLoginModel.create({
      userId: newUser.get("id"),
      email,
      passwordhash: hashPwd,
      isloginactive: 1
    });

    //  Send credentials via email
    const mailSubject = "Welcome to SendItToo - Your Account Credentials";
    const mailBody = `
      <div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:auto;">
        <h2>Welcome to SendItToo!</h2>
        <p>Hi ${sanitizedFirstName},</p>
        <p>Your customer account has been created successfully. Here are your credentials:</p>
        <ul>
          <li><strong>Email (Username):</strong> ${email}</li>
          <li><strong>Temporary Password:</strong> ${plainPassword}</li>
        </ul>
        <p>Please log in and change your password immediately for security reasons.</p>
        <p>— SendItToo Support Team</p>
      </div>
    `;

    const emailSent = await sendOTPEmail(email, { mailSubject, mailBody });

    if (!emailSent) {
      return response(req, res, [{ userId }], "User created but email sending failed", 201);
    }

    return response(req, res, [{ userId }], "User created successfully. Credentials sent to email.", 201);

  } catch (err) {
    console.error("user creation error:", err);
    return response(req, res, [err], "Internal server error", 500);
  }
};

// Update User (customer)

export const updateUser = async (req: any, res: any): Promise<any> => {
  try {

    if (!req.body || Object.keys(req.body).length === 0) {
      return response(req, res, [], 'Request body is required', 400);
    }

    const userId = req.params.userId
    const {
      firstName,
      lastName,
      email,
      mobile,
      countryCode,
      dob,
      addressone,
      addresstwo,
      city,
      country,
      postalCode
    } = req.body;

    if (!userId) return response(req, res, [], 'User ID is required', 400);

    const sanitizedFirstName = firstName ? sanitizeAndValidateName(firstName)?.sanitized : null;
    const sanitizedLastName = lastName ? sanitizeAndValidateName(lastName)?.sanitized : null;

    const user = await UserRegistration.findOne({ where: { userId } });
    if (!user) return response(req, res, [], 'User not found', 404);

    if (email) {
      const existingEmail = await UserRegistration.findOne({
        where: {
          email,
          userId: { [Op.ne]: userId }
        },
        attributes: ['id']
      });

      if (existingEmail) {
        return response(req, res, [], 'Email already exists', 400);
      }
    }

    const updateData: any = {};
    if (sanitizedFirstName) updateData.firstname = sanitizedFirstName;
    if (sanitizedLastName) updateData.lastname = sanitizedLastName;
    if (email) updateData.email = email;
    if (mobile) updateData.mobile = mobile;
    if (countryCode) updateData.countryCode = countryCode;
    if (dob) updateData.dob = dob;
    if (addressone) updateData.addressone = addressone;
    if (addresstwo) updateData.addresstwo = addresstwo;
    if (city) updateData.city = city;
    if (country) updateData.country = country;
    if (postalCode) updateData.postalcode = postalCode;

    if (sanitizedFirstName && sanitizedLastName) {
      updateData.username = `${sanitizedFirstName} ${sanitizedLastName}`;
    }

    await UserRegistration.update(updateData, { where: { userId } });

    if (email) {
      const userRecord = await UserRegistration.findOne({ where: { userId }, attributes: ['id'] });
      await UserLoginModel.update({ email }, { where: { userId: userRecord?.get('id') } });
    }

    const updatedUser = await UserRegistration.findOne({ where: { userId } });
    const requiredFields = ['email', 'mobile', 'dob', 'addressone', 'city', 'country', 'postalcode'];
    const isProfileComplete = requiredFields.every((field) => !!(updatedUser as any)[field]);

    await UserRegistration.update(
      { profile_complete_status: isProfileComplete ? 1 : 2 },
      { where: { userId } }
    );

    return response(req, res, [], 'User updated successfully', 200);
  } catch (err) {
    console.error('User update error:', err);
    return response(req, res, [err], 'Internal server error', 500);
  }
};

// get ac details 
export const getUserDetails = async (req: any, res: any): Promise<any> => {
  try {
    const { userId } = req.params;

    if (!userId) return response(req, res, [], 'User ID is required', 400);

    const user = await UserRegistration.findOne({
      where: { userId },
      include: [{
        model: UserLoginModel,
        as: 'loginDetails',
        attributes: ['isloginactive'],
        required: false
      }],
      attributes: {
        exclude: ['createdAt', 'updatedAt']
      }
    });

    if (!user) return response(req, res, [], 'User not found', 404);

    const login = user.get('loginDetails') as any;

    const userData = {
      id: user.get('id'),
      userId: user.get('userId'),
      username: user.get('username'),
      firstname: user.get('firstname'),
      lastname: user.get('lastname'),
      email: user.get('email'),
      mobile: user.get('mobile'),
      countryCode: user.get('countryCode'),
      dob: user.get('dob'),
      addressone: user.get('addressone'),
      addresstwo: user.get('addresstwo'),
      city: user.get('city'),
      country: user.get('country'),
      postalcode: user.get('postalcode'),
      isemailverified: user.get('isemailverified'),
      isuseractive: user.get('isuseractive'),
      isloginactive: login?.isloginactive ?? 0,
      profile_complete_status: user.get('profile_complete_status'),
      usertype: user.get('usertype')
    };

    return response(req, res, userData, 'User details fetched successfully', 200);
  } catch (err) {
    console.error('Get user details error:', err);
    return response(req, res, [err], 'Internal server error', 500);
  }
};

// update Status
export const updateUserStatus = async (req: any, res: any): Promise<any> => {
  try {
    if (!req.body || Object.keys(req.body).length === 0) {
      return response(req, res, [], 'Request body is required', 400);
    }

    const { userId, isuseractive } = req.body;

    if (!userId || typeof isuseractive !== 'number') {
      return response(req, res, [], 'User ID and status (0 or 1) are required', 400);
    }

    const user = await UserRegistration.findOne({ where: { userId } });
    if (!user) return response(req, res, [], 'User not found', 404);

    const internalUserId = user.get('id');

    // Update status in both tables
    await Promise.all([
      UserRegistration.update({ isuseractive }, { where: { userId } }),
      UserLoginModel.update({ isloginactive: isuseractive }, { where: { userId: internalUserId } })
    ]);

    const statusText = isuseractive === 1 ? 'activated' : 'deactivated';
    return response(req, res, [], `User ${statusText} successfully`, 200);
  } catch (err) {
    console.error('User status update error:', err);
    return response(req, res, [err], 'Internal server error', 500);
  }
};

// delete user 
export const deleteUser = async (req: any, res: any): Promise<any> => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return response(req, res, [], 'User ID is required', 400);
    }

    const user = await UserRegistration.findOne({ where: { userId } });
    if (!user) {
      return response(req, res, [], 'User not found', 404);
    }

    const internalUserId = user.get('id');

    await UserLoginModel.destroy({
      where: { userId: internalUserId }
    });

    await UserRegistration.destroy({
      where: { userId }
    });

    return response(req, res, [], 'User deleted permanently', 200);
  } catch (err) {
    console.error('Hard delete error:', err);
    return response(req, res, [err], 'Internal server error', 500);
  }
};

export const exportAllUsersData = async (req: any, res: any): Promise<any> => {
  try {
    const users = await UserRegistration.findAll({
      where: { usertype: "USER" },
      include: [
        {
          model: UserLoginModel,
          as: "loginDetails",
          attributes: ["isloginactive"]
        }
      ],
      attributes: [
        "id",
        "userId",
        "username",
        "firstname",
        "lastname",
        "email",
        "mobile",
        "countryCode",
        "dob",
        "city",
        "country",
        "postalcode",
        "isuseractive",
        "isemailverified",
        "profile_complete_status",
        "createdAt"
      ],
      order: [["createdAt", "DESC"]],
      raw: true,
      nest: true
    });

    if (!users || users.length === 0) {
      return response(req, res, [], "No users found", 404);
    }

    // Map data for export
    const exportData = users.map((u: any) => ({
      UserID: u.userId,
      Username: u.username,
      FirstName: u.firstname,
      LastName: u.lastname,
      Email: u.email,
      Mobile: u.mobile,
      CountryCode: u.countryCode,
      DOB: u.dob,
      City: u.city,
      Country: u.country,
      PostalCode: u.postalcode,
      IsActive: u.isuseractive ? "Active" : "Inactive",
      IsEmailVerified: u.isemailverified ? "Yes" : "No",
      ProfileStatus:
        u.profile_complete_status === 1
          ? "Complete"
          : u.profile_complete_status === 2
            ? "Incomplete"
            : "Not Started",
      LoginActive: u.loginDetails?.isloginactive ? "Yes" : "No",
      CreatedAt: u.createdAt
    }));

    const json2csv = new Json2CsvParser({ header: true });
    const csv = json2csv.parse(exportData);

    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=all_users_export.csv"
    );

    return res.status(200).end(csv);
  } catch (err) {
    console.error("exportAllUsersData error:", err);
    return response(req, res, [err], "Internal server error", 500);
  }
};


// Admin: Get full customer (user) KYC details and their transactions
export const getCustomerWithTransactions = async (req: any, res: any): Promise<any> => {
  try {
    const { userId } = req.params;
    if (!userId) return response(req, res, [], 'User ID is required', 400);

    const user = await UserRegistration.findOne({
      where: { userId },
      include: [{
        model: UserLoginModel,
        as: 'loginDetails',
        attributes: ['isloginactive'],
        required: false
      }]
    });

    if (!user) return response(req, res, [], 'User not found', 404);

    const userData = {
      id: user.get('id'),
      userId: user.get('userId'),
      username: user.get('username'),
      firstname: user.get('firstname'),
      lastname: user.get('lastname'),
      email: user.get('email'),
      mobile: user.get('mobile'),
      countryCode: user.get('countryCode'),
      dob: user.get('dob'),
      addressone: user.get('addressone'),
      addresstwo: user.get('addresstwo'),
      city: user.get('city'),
      country: user.get('country'),
      postalcode: user.get('postalcode'),
      isemailverified: user.get('isemailverified'),
      isuseractive: user.get('isuseractive'),
      isloginactive: (user.get('loginDetails') as any)?.isloginactive ?? 0,
      profile_complete_status: user.get('profile_complete_status'),
      usertype: user.get('usertype'),
      createdAt: user.get('createdAt')
    };

    // Send money transactions (Transaction model) by senderId (matches decrypted userId)
    const sendMoneyTransactions = await Transaction.findAll({
      where: { senderId: userId },
      order: [['createdAt', 'DESC']],
      attributes: [
        'txnId', 'sendAmount', 'sendAmountCurrency', 'receivedAmount', 'receivedAmountCurrency',
        'fee', 'exchangeRate', 'totalPayable', 'status', 'purposeOfTransfer', 'createdAt'
      ]
    });

    // Other transaction history (airtime/bills etc.) by userId in history table
    const otherTransactions = await TransactionHistoryModel.findAll({
      where: { userId },
      order: [['createdAt', 'DESC']],
      attributes: [
        'id', 'transactionRef', 'paymentRef', 'transactionType', 'amount', 'currency',
        'transactionStatus', 'message', 'createdAt'
      ]
    });

    return response(req, res, {
      user: userData,
      sendMoneyTransactions,
      otherTransactions
    }, 'Customer details with transactions fetched successfully', 200);

  } catch (err) {
    console.error('getCustomerWithTransactions error:', err);
    return response(req, res, [err], 'Internal server error', 500);
  }
};








