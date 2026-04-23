import { Resend } from 'resend';

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

const FROM = process.env.EMAIL_FROM || 'GolfDraw <noreply@golfdraw.com>';

export async function sendWinnerNotification(email: string, name: string, matchCount: number, amount: string) {
  if (!resend) return { data: null, error: null };
  return resend.emails.send({
    from: FROM,
    to: email,
    subject: `🏆 Congratulations! You matched ${matchCount} numbers!`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #059669;">Congratulations, ${name}!</h1>
        <p>Great news — you matched <strong>${matchCount} numbers</strong> in this month's draw!</p>
        <p>Your prize: <strong style="color: #059669; font-size: 24px;">${amount}</strong></p>
        <p>To claim your prize, please log in and upload proof of your scores.</p>
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard/winnings"
           style="display: inline-block; background: #059669; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; margin-top: 16px;">
          View Your Winnings
        </a>
        <p style="color: #94a3b8; margin-top: 24px; font-size: 14px;">
          GolfDraw — Play Golf. Win Prizes. Support Charity.
        </p>
      </div>
    `,
  });
}

export async function sendDrawResultsNotification(email: string, name: string, month: string) {
  if (!resend) return { data: null, error: null };
  return resend.emails.send({
    from: FROM,
    to: email,
    subject: `📊 ${month} Draw Results Are In!`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h1>Hi ${name},</h1>
        <p>The ${month} draw results have been published!</p>
        <p>Log in to check if you're a winner.</p>
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard/draws"
           style="display: inline-block; background: #059669; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; margin-top: 16px;">
          View Draw Results
        </a>
      </div>
    `,
  });
}

export async function sendPaymentConfirmation(email: string, name: string, amount: string) {
  if (!resend) return { data: null, error: null };
  return resend.emails.send({
    from: FROM,
    to: email,
    subject: `💰 Your prize payment has been processed!`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h1>Payment Processed!</h1>
        <p>Hi ${name},</p>
        <p>Your prize of <strong>${amount}</strong> has been marked as paid.</p>
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard/winnings"
           style="display: inline-block; background: #059669; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; margin-top: 16px;">
          View Details
        </a>
      </div>
    `,
  });
}
