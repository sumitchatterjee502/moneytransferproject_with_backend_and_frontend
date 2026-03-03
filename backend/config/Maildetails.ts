const otpMailBodyTemplate = {
    mailSubject : "Your Senditoo OTP",
    mailBody : "<p>Your OTP is [VAR_OTP]</p>"
}

//
const forgetPasswordOtpTemplate = {
    mailSubject : "Reset Your Password",
    mailBody : `<p>Hi [Customer_First_Name],</p>
    <p>We've sent a special code to verify your identity. Your One-Time Password (OTP) is: [VAR_OTP]</p>
    <p>Enter this code to complete your login and access your account securely.</p>
    <p>If you didn't request this login, please contact our support team immediately.</p>
    <p>Best regards,</p>
    <p>SENDITOO Support</p>
    `
}
//const loginOTPEmailTemplate ={}

const emailVerifyTemplate = {
    mailSubject : "Welcome to SENDITOO",
    mailBody: `
        <p>Hello [Customer_First_Name]</p>
        <p>To complete your account setup, we need to verify your email address. Your One-Time Password (OTP) is: [VAR_OTP].</p>
        <p>Enter this code to confirm your email and start exploring our services.</p>
        <p>If you have any questions or need help, feel free to reach out to our support team.</p></br></br>
        <p>Best regards,</p>
        <p>SENDITOO Support</p>`
}

const welcomeCustomer = {
    mailSubject : "Welcome to SENDITOO! 🎉",
    mailBody:`
        <p>Hi [Customer_First_Name]</p>

        <p>A warm welcome to SENDITOO! We're thrilled to have you on board. 😊</p>

        <p><b>Here's what you can expect next:</b></p>
        <p>
        - Fast and efficient transfers with minimal fees.</br>
        - Convenience of purchasing airtime and electricity tokens for your loved ones </br>
        - Access to our dedicated support team</br>
        - Options to save your favourite transactions for quick repeat transfers </br>
        - 24/7 online services </br>
        </p>
        <p>If you have any questions or need assistance, please don't hesitate to reach out. We're here to help.</p>

        <p>Thanks for choosing SENDITOO We're looking forward to a successful partnership! 🚀</p></br></br>
        <p>Best regards,</p>
        <p>SENDITOO Support</p>

    `
}

export {
    otpMailBodyTemplate,
    forgetPasswordOtpTemplate,
    //loginOTPEmailTemplate,
    welcomeCustomer,
    emailVerifyTemplate,
}

