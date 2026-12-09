import { Resend } from 'resend';

const getFromAddress = () => process.env.EMAIL_FROM ?? 'onboarding@resend.dev';

const escapeHtml = (value: string) => value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const sendPasswordResetEmail = async (toEmail: string, token: string) => {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const resetLink = `gathering://reset-password?token=${token}`;

    await resend.emails.send({
        from: getFromAddress(),
        to: toEmail,
        subject: 'Reset your Gathering password',
        html: `<p>Tap the link below to reset your password. It expires in 1 hour.</p>
               <a href="${resetLink}">Reset password</a>
               <p>If you didn't request this, you can ignore this email.</p>`,
    });
}

export const sendContentRejectedEmail = async (
    toEmail: string,
    campaignName: string,
    reason: string,
    invitationId: number
) => {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const editLink = `${process.env.FRONTEND_URL}/invitations/${invitationId}/edit`;

    const {error} = await resend.emails.send({
        from: getFromAddress(),
        to: toEmail,
        subject: 'Your Gathering campaign was not approved',
        html: `<p>Your campaign "${escapeHtml(campaignName)}" was reviewed and could not be approved.</p>
               <p><strong>Reason:</strong> ${escapeHtml(reason)}</p>
               <p>You can edit the campaign and resubmit it for review.</p>
               <a href="${editLink}">Edit campaign</a>`,
    });

    if (error) {
        throw new Error(error.message);
    }
}
