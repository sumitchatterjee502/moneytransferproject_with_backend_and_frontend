import { Op } from 'sequelize';
import UserRegistration from '../../model/UserRegistration';
import UserLoginModel from '../../model/UserLoginModel';
import { PasswordHash } from '../../../Utils/util';
import { response } from '../../../Helpers/response';
import { sendOTPEmail } from '../../../Helpers/sendEmail';
import {
  sanitizeAndValidateName,
  validEmail,
} from '../../../Helpers/inputValidatior';
import { Parser as Json2CsvParser } from "json2csv";

const generateStrongPassword = (len = 12): string => {
  const lowers = 'abcdefghijklmnopqrstuvwxyz';
  const uppers = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const numbers = '0123456789';
  const specials = '@#$%';
  const all = lowers + uppers + numbers + specials;

  const pick = (set: string) => set[Math.floor(Math.random() * set.length)];

  // Ensure one of each required set
  const req = [pick(lowers), pick(uppers), pick(numbers), pick(specials)];
  const rest: string[] = [];
  for (let i = 0; i < Math.max(0, len - req.length); i++) {
    rest.push(pick(all));
  }

  // Shuffle
  const combined = [...req, ...rest];
  for (let i = combined.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [combined[i], combined[j]] = [combined[j], combined[i]];
  }
  return combined.join('');
};

const generateUniqueUserId = async () => {
  let userId = '';
  let unique = false;
  while (!unique) {
    const random = Math.floor(10000 + Math.random() * 90000);
    userId = `u-${random}`;
    const exists = await UserRegistration.findOne({ where: { userId } });
    if (!exists) unique = true;
  }
  return userId;
};

export const listOperators = async (req: any, res: any): Promise<any> => {
  try {
    const { page = 1, limit = 10, keyword, status } = req.body || {};

    const pageNum = parseInt(page as string, 10) || 1;
    const limitNum = parseInt(limit as string, 10) || 10;
    const offset = (pageNum - 1) * limitNum;

    const where: any = { usertype: "OPERATOR" };
                                                    
    if (status === 1 || status === "1") {
      where.isuseractive = 1;
    } else if (status === 0 || status === "0") {
      where.isuseractive = 0;
    }

    if (keyword) {
      where[Op.or] = [
        { username: { [Op.like]: `%${keyword}%` } },
        { email: { [Op.like]: `%${keyword}%` } },
        { userId: { [Op.like]: `%${keyword}%` } }
      ];
    }

    const total = await UserRegistration.count({ where });

    const operators = await UserRegistration.findAll({
      where,
      limit: limitNum,
      offset,
      order: [["createdAt", "DESC"]],
      include: [
        {
          model: UserLoginModel,
          as: "loginDetails",
          attributes: ["isloginactive"],
        }
      ],
      attributes: [
        "id",
        "userId",
        "username",
        "email",
        "mobile",
        "isuseractive",
        "createdAt"
      ]
    });

    return response(req, res, {
      total,
      page: pageNum,
      perPage: limitNum,
      operators
    }, "Operators fetched successfully", 200);

  } catch (err) {
    console.error("listOperators error:", err);
    return response(req, res, [err], "Internal server error", 500);
  }
};

export const createOperator = async (req: any, res: any): Promise<any> => {
  try {
    if (!req.body || Object.keys(req.body).length === 0) {
      return response(req, res, [], 'Request body is required', 400);
    }

    const { firstName, lastName, email, mobile, countryCode } = req.body;

    if (!firstName || !sanitizeAndValidateName(firstName)) {
      return response(req, res, [], 'Valid First Name is required', 400);
    }
    if (!lastName || !sanitizeAndValidateName(lastName)) {
      return response(req, res, [], 'Valid Last Name is required', 400);
    }

    if (!email || !validEmail(email)) {
      return response(req, res, [], 'Valid Email is required', 400);
    }

    const sanitizedFirstName = sanitizeAndValidateName(firstName).sanitized;
    const sanitizedLastName = sanitizeAndValidateName(lastName).sanitized;

    const existing = await UserRegistration.findOne({
      where: { email },
      attributes: ['id', 'userId', 'usertype'],
    });
    if (existing) {
      return response(req, res, [], 'Email already exists', 400);
    }

    const userId = await generateUniqueUserId();
    const username = `${sanitizedFirstName} ${sanitizedLastName}`;
    const plainPassword = generateStrongPassword(12);
    const passwordhash = await PasswordHash(plainPassword);

    const newUser = await UserRegistration.create({
      username,
      firstname: sanitizedFirstName,
      lastname: sanitizedLastName,
      email,
      mobile: mobile ?? null,
      countryCode: countryCode ?? null,
      userId,
      usertype: 'OPERATOR',
      isuseractive: 1,
      isemailverified: 1,
      profile_complete_status: 0,
    });

    await UserLoginModel.create({
      userId: newUser.get('id'),
      email,
      passwordhash,
      isloginactive: 1,
    });

    //  Prepare welcome + credentials email
    const mailSubject = ' Welcome to SendItToo Operator Portal!';
    const mailBody = `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:auto;background:#f9f9f9;padding:20px;border-radius:8px;">
    <h2 style="color:#2c3e50;">Welcome, ${sanitizedFirstName}!</h2>
    
    <p>Your operator account for <strong>SendItToo</strong> has been created successfully.</p>
    
    <p>You can now log in using the credentials provided below:</p>
    
    <table style="border:1px solid #ddd;padding:10px;margin:20px 0;background:#fff;width:100%;max-width:500px;">
      <tr>
        <td><strong>Email (Username):</strong></td>
        <td>${email}</td>
      </tr>
      <tr>
        <td><strong>Temporary Password:</strong></td>
        <td>${plainPassword}</td>
      </tr>
    </table>

    <p style="color:#e74c3c;"><strong> Important:</strong> Please change your password immediately after logging in to secure your account.</p>

    <p>Once logged in, you’ll have access to the operator dashboard where you can manage transactions and monitor activity.</p>

    <p style="margin-top:20px;">Best regards,<br><strong>SendItToo Admin Team</strong></p>
  </div>
`;
    // Send credentials via email
    const emailSent = await sendOTPEmail(email, { mailSubject, mailBody });

    if (!emailSent) {
      return response(
        req,
        res,
        [{ userId }],
        'Operator created but welcome email failed to send',
        201
      );
    }

    return response(
      req,
      res,
      [{ userId }],
      'Operator created successfully. Welcome email sent.',
      201
    );
  } catch (err) {
    console.error('createOperator error:', err);
    return response(req, res, [err], 'Internal server error', 500);
  }
};


export const getOperatorDetails = async (req: any, res: any): Promise<any> => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return response(req, res, [], "Operator ID is required", 400);
    }

    const operator = await UserRegistration.findOne({
      where: { userId, usertype: "OPERATOR" },
      include: [
        { model: UserLoginModel, as: "loginDetails", attributes: ["isloginactive"] }
      ],
      attributes: { exclude: ["passwordhash"] }
    });

    if (!operator) {
      return response(req, res, [], "Operator not found", 404);
    }

    return response(req, res, [operator], "Operator details fetched", 200);
  } catch (err) {
    console.error("getOperatorDetails error:", err);
    return response(req, res, [err], "Internal server error", 500);
  }
};


export const updateOperator = async (req: any, res: any): Promise<any> => {
  try {
    if (!req.body || Object.keys(req.body).length === 0) {
      return response(req, res, [], 'Request body is required', 400);
    }
    const { operatorId } = req.params;
    const { firstName, lastName, email, mobile, countryCode } = req.body;

    const operator = await UserRegistration.findOne({ where: { userId: operatorId, usertype: "OPERATOR" } });
    if (!operator) return response(req, res, [], "Operator not found", 404);

    const updateData: any = {};

    if (firstName) updateData.firstname = sanitizeAndValidateName(firstName)?.sanitized;
    if (lastName) updateData.lastname = sanitizeAndValidateName(lastName)?.sanitized;
    if (firstName && lastName) {
      updateData.username = `${sanitizeAndValidateName(firstName)?.sanitized} ${sanitizeAndValidateName(lastName)?.sanitized}`;
    }
    if (email && validEmail(email)) updateData.email = email;
    if (mobile) updateData.mobile = mobile;
    if (countryCode) updateData.countryCode = countryCode;

    await UserRegistration.update(updateData, { where: { userId: operatorId } });

    if (email) {
      const userRecord = await UserRegistration.findOne({ where: { userId: operatorId }, attributes: ["id"] });
      await UserLoginModel.update({ email }, { where: { userId: userRecord?.get("id") } });
    }

    return response(req, res, [], "Operator updated successfully", 200);
  } catch (err) {
    console.error("updateOperator error:", err);
    return response(req, res, [err], "Internal server error", 500);
  }
};

export const updateOperatorStatus = async (req: any, res: any): Promise<any> => {
  try {
    if (!req.body || Object.keys(req.body).length === 0) {
      return response(req, res, [], 'Request body is required', 400);
    }
    const { operatorId, status } = req.body;

    if (!operatorId || (status !== 0 && status !== 1)) {
      return response(req, res, [], "Operator ID and status (0 or 1) required", 400);
    }

    const operator = await UserRegistration.findOne({
      where: { userId: operatorId, usertype: "OPERATOR" }
    });

    if (!operator) {
      return response(req, res, [], "Operator not found", 404);
    }

    const internalUserId = operator.get("id");

    await Promise.all([
      UserRegistration.update(
        { isuseractive: status },
        { where: { userId: operatorId } }
      ),
      UserLoginModel.update(
        { isloginactive: status },
        { where: { userId: internalUserId } }
      )
    ]);

    const statusText = status === 1 ? "activated" : "deactivated";

    return response(req, res, [], `Operator ${statusText} successfully`, 200);

  } catch (err) {
    console.error("updateOperatorStatus error:", err);
    return response(req, res, [err], "Internal server error", 500);
  }
};

export const deleteOperator = async (req: any, res: any): Promise<any> => {
  try {
    if (!req.body || Object.keys(req.body).length === 0) {
      return response(req, res, [], 'Request body is required', 400);
    }
    const { operatorId } = req.body;

    const operator = await UserRegistration.findOne({ where: { userId: operatorId, usertype: "OPERATOR" } });
    if (!operator) return response(req, res, [], "Operator not found", 404);

    const internalUserId = operator.get("id");

    await Promise.all([
      UserLoginModel.destroy({ where: { userId: internalUserId } }),
      UserRegistration.destroy({ where: { userId: operatorId } })
    ]);

    return response(req, res, [], "Operator deleted successfully", 200);
  } catch (err) {
    console.error("deleteOperator error:", err);
    return response(req, res, [err], "Internal server error", 500);
  }
};

export const exportAllOperatorsData = async (req: any, res: any): Promise<any> => {
  try {
    const operators = await UserRegistration.findAll({
      where: { usertype: "OPERATOR" },
      include: [
        {
          model: UserLoginModel,
          as: "loginDetails",
          attributes: ["isloginactive"],
        },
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
        "isuseractive",
        "isemailverified",
        "profile_complete_status",
        "createdAt",
      ],
      order: [["createdAt", "DESC"]],
      raw: true,
      nest: true,
    });

    if (!operators || operators.length === 0) {
      return response(req, res, [], "No operators found", 404);
    }
    
    const exportData = operators.map((op: any) => ({
      OperatorID: op.userId,
      Username: op.username,
      FirstName: op.firstname,
      LastName: op.lastname,
      Email: op.email,
      Mobile: op.mobile,
      CountryCode: op.countryCode,
      IsActive: op.isuseractive ? "Active" : "Inactive",
      IsEmailVerified: op.isemailverified ? "Yes" : "No",
      ProfileStatus:
        op.profile_complete_status === 1
          ? "Complete"
          : op.profile_complete_status === 2
          ? "Incomplete"
          : "Not Started",
      LoginActive: op.loginDetails?.isloginactive ? "Yes" : "No",
      CreatedAt: op.createdAt,
    }));

    const json2csv = new Json2CsvParser({ header: true });
    const csv = json2csv.parse(exportData);

    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=all_operators_export.csv"
    );

    return res.status(200).end(csv);
  } catch (err) {
    console.error("exportAllOperatorsData error:", err);
    return response(req, res, [err], "Internal server error", 500);
  }
};


