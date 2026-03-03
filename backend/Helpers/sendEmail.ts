import * as nodemailer from 'nodemailer';

const sendOTPEmail = async(recipientEmail: any, customizedEmail: any)=> {
    try {
        // Step 1: Create a transporter with timeout configuration
        const transporter = nodemailer.createTransport({
            host: process.env.EMAIL_HOST as string,
            port: parseInt(process.env.EMAIL_PORT as string),
            secure: process.env.EMAIL_SECURE as string === 'true',
            auth: {
                user: process.env.EMAIL_USERNAME, // your email address
                pass: process.env.EMAIL_PASSWORD  // your email app password or SMTP password
            },
            connectionTimeout: 10000, // 10 seconds connection timeout
            greetingTimeout: 10000,   // 10 seconds greeting timeout
            socketTimeout: 15000      // 15 seconds socket timeout
        });
        
        // Step 2: Email content
        const mailOptions = {
            from: process.env.EMAIL_USERNAME,
            to: recipientEmail,
            subject: customizedEmail.mailSubject,
            html: customizedEmail.mailBody
        };

        //console.log("mailOptions", mailOptions);
        
        // Step 3: Send email with timeout
        const info = await transporter.sendMail(mailOptions);
        console.log('Email sent successfully:', info.messageId);
        return true;
    } catch (error) {
        console.error(' Failed to send email:', error);
        //throw error;
        return false;
    }
}

export {sendOTPEmail}
