import ApiError from '../../../errors/apiError';
import httpStatus from 'http-status';
import { Transporter } from '../../../helpers/Transporter';

interface ContactPayload {
    email: string;
    firstName: string;
    lastName: string;
    subject: string;
    text: string;
}

const contactUs = async (payload: ContactPayload): Promise<{ message: string }> => {
    const { email, firstName, lastName, subject, text } = payload;

    if (!email || !firstName || !lastName || !subject || !text) {
        throw new ApiError(httpStatus.INTERNAL_SERVER_ERROR, 'Mising Email required fields!');
    }
    const contactToEmail = process.env.CONTACT_TO_EMAIL?.trim();
    if (!contactToEmail) {
        console.error('[contact] CONTACT_TO_EMAIL is not configured; set it in the API environment to receive contact messages.');
        throw new ApiError(httpStatus.INTERNAL_SERVER_ERROR, 'Contact recipient is not configured.');
    }
    try {
        const mailOptions = {
            from: `"${firstName + ' ' + lastName}" <${email}>`,
            to: contactToEmail,
            subject: subject,
            text: text
        };
        await Transporter.sendMail(mailOptions);
        return {
            message: "Successfull message has been sent !"
        }
    } catch (error) {
        throw new ApiError(httpStatus.NO_CONTENT, "Unable to send message !")
    }
}

export const ContactService = {
    contactUs
}