import nodemailer from 'nodemailer';

export type WorkerApprovalEmailParams = {
  to: string;
  workerName: string;
  workerId: string;
  password?: string;
  serviceArea: string;
  designation?: string;
};

/**
 * Sends an official approval email with credentials to the healthcare worker.
 * Uses free Gmail SMTP (or any standard SMTP).
 * Free quota: 500 emails/day with a regular Google Account.
 */
export async function sendWorkerApprovalEmail(params: {
  to: string;
  workerName: string;
  workerId: string;
  password?: string;
  serviceArea: string;
  designation?: string;
}): Promise<{ success: boolean; error?: string }> {
  const { to, workerName, workerId, password, serviceArea, designation } = params;

  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPassRaw = process.env.SMTP_PASS?.trim();
  const smtpPass = smtpPassRaw ? smtpPassRaw.replace(/\s+/g, '') : '';
  const smtpFrom = process.env.SMTP_FROM?.trim() || (smtpUser ? `"SwasthyaSetu Health Administration" <${smtpUser}>` : '');

  // Check if SMTP is configured
  if (!smtpUser || !smtpPass) {
    const errorMsg = 'SMTP credentials not properly configured. Ensure SMTP_USER and SMTP_PASS are set in .env';
    console.warn('\n======================================================');
    console.warn(`⚠️  [SMTP Notice] ${errorMsg}`);
    console.warn(`Target Worker: ${workerName} <${to}> | ID: ${workerId}`);
    console.warn('======================================================\n');
    return { success: false, error: errorMsg };
  }

  try {
    console.log(`[SMTP] Initializing secure connection to smtp.gmail.com:465 for ${smtpUser}...`);
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
      connectionTimeout: 15000,
      greetingTimeout: 15000,
      socketTimeout: 20000,
    });

    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Application Approved - SwasthyaSetu</title>
  <style type="text/css">
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; outline: none; text-decoration: none; }
    @media only screen and (max-width: 480px) {
      .email-wrapper { padding: 8px 4px !important; }
      .email-card { border-radius: 12px !important; }
      .header-cell { padding: 22px 14px !important; }
      .content-cell { padding: 18px 12px !important; }
      .credential-box { padding: 12px 10px !important; }
      .credential-val { font-size: 13.5px !important; padding: 8px 10px !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #F1F5F9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; width: 100% !important; min-width: 100%;">
  
  <!-- Full Background Wrapper -->
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="email-wrapper" style="width: 100%; margin: 0; padding: 16px 8px; background-color: #F1F5F9; border-collapse: collapse;">
    <tr>
      <td align="center" style="padding: 0;">
        
        <!-- Main Email Container -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="email-card" style="max-width: 520px; width: 100%; margin: 0 auto; background-color: #FFFFFF; border-radius: 16px; overflow: hidden; border: 1px solid #E2E8F0; border-collapse: collapse; box-shadow: 0 4px 14px rgba(15, 23, 42, 0.06);">
          
          <!-- Header Banner -->
          <tr>
            <td align="center" class="header-cell" style="background-color: #042625; background: linear-gradient(135deg, #042625 0%, #0F766E 100%); padding: 26px 18px; text-align: center; color: #FFFFFF;">
              <div style="display: inline-block; background-color: rgba(255, 255, 255, 0.16); border: 1px solid rgba(255, 255, 255, 0.28); padding: 4px 12px; border-radius: 999px; font-size: 11px; font-weight: 700; letter-spacing: 0.5px; margin-bottom: 10px; color: #5EEAD4; text-transform: uppercase;">
                Official Onboarding Notice
              </div>
              <h1 style="margin: 0 0 6px 0; font-size: 22px; font-weight: 800; letter-spacing: -0.3px; color: #FFFFFF; line-height: 1.25;">
                Application Approved!
              </h1>
              <p style="margin: 0; font-size: 13px; color: #CCFBF1; line-height: 1.5;">
                Your healthcare worker registration is verified and activated.
              </p>
            </td>
          </tr>

          <!-- Main Content Body -->
          <tr>
            <td class="content-cell" style="padding: 22px 18px 24px 18px; background-color: #FFFFFF;">
              
              <div style="font-size: 16px; font-weight: 700; color: #0F172A; margin-bottom: 8px;">
                Dear ${workerName},
              </div>
              
              <p style="font-size: 13.5px; color: #475569; line-height: 1.6; margin: 0 0 20px 0;">
                Congratulations! The District Health Administration has reviewed and approved your application. Your field identity badge has been issued, and you are now officially registered as an active <strong style="color: #0F766E;">${designation || 'ASHA Health Worker'}</strong>.
              </p>

              <!-- Credentials Card (100% Mobile Optimized Stacked Layout) -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; background-color: #FFFFFF; border: 2px solid #0D9488; border-radius: 12px; margin: 0 0 20px 0; border-collapse: separate; overflow: hidden; box-sizing: border-box;">
                
                <!-- Credentials Header (Stacked to prevent side-by-side cutoff on phones) -->
                <tr>
                  <td style="background-color: #042E2B; padding: 12px 14px; border-bottom: 2px solid #14B8A6;">
                    <div style="font-size: 12px; font-weight: 800; color: #FFFFFF; letter-spacing: 0.5px; text-transform: uppercase;">
                      🛡️ Official Field Access Credentials
                    </div>
                    <div style="font-size: 10.5px; font-weight: 700; color: #5EEAD4; letter-spacing: 0.4px; text-transform: uppercase; margin-top: 3px;">
                      Status: Verified &bull; Active Field Worker
                    </div>
                  </td>
                </tr>

                <!-- Credentials Fields -->
                <tr>
                  <td class="credential-box" style="padding: 14px 12px 8px 12px; background-color: #F8FAFC;">
                    
                    <!-- Field 1: Worker ID -->
                    <div style="margin-bottom: 12px;">
                      <div style="font-size: 11px; font-weight: 800; color: #475569; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px;">
                        Assigned Worker ID <span style="font-weight: 500; color: #64748B; font-size: 10px;">(Field Login ID)</span>
                      </div>
                      <div class="credential-val" style="background-color: #042E2B; border: 1.5px solid #0D9488; border-radius: 8px; padding: 9px 12px; color: #5EEAD4; font-family: Consolas, 'Courier New', Courier, monospace; font-size: 15px; font-weight: 800; letter-spacing: 1.2px; word-break: break-all; box-sizing: border-box;">
                        ${workerId}
                      </div>
                    </div>

                    <!-- Field 2: Login Email -->
                    <div style="margin-bottom: 12px;">
                      <div style="font-size: 11px; font-weight: 800; color: #475569; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px;">
                        Registered Login Email
                      </div>
                      <div class="credential-val" style="background-color: #FFFFFF; border: 1.5px solid #CBD5E1; border-radius: 8px; padding: 9px 12px; color: #0F172A; font-family: Consolas, 'Courier New', Courier, monospace; font-size: 13px; font-weight: 700; word-break: break-all; box-sizing: border-box;">
                        ${to}
                      </div>
                    </div>

                    <!-- Field 3: Initial Password -->
                    <div style="margin-bottom: 12px;">
                      <div style="font-size: 11px; font-weight: 800; color: #475569; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px;">
                        Initial Password <span style="font-weight: 600; color: #D97706; font-size: 10px;">(Keep confidential)</span>
                      </div>
                      <div class="credential-val" style="background-color: #FEF3C7; border: 1.5px solid #FCD34D; border-radius: 8px; padding: 9px 12px; color: #92400E; font-family: Consolas, 'Courier New', Courier, monospace; font-size: 14px; font-weight: 800; letter-spacing: 0.6px; word-break: break-all; box-sizing: border-box;">
                        ${password || '(Your registered password)'}
                      </div>
                    </div>

                    <!-- Field 4: Assigned Ward -->
                    <div style="margin-bottom: 6px;">
                      <div style="font-size: 11px; font-weight: 800; color: #475569; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px;">
                        Assigned Ward / Beat <span style="font-weight: 500; color: #0284C7; font-size: 10px;">(Jurisdiction)</span>
                      </div>
                      <div class="credential-val" style="background-color: #E0F2FE; border: 1.5px solid #BAE6FD; border-radius: 8px; padding: 9px 12px; color: #0369A1; font-size: 13px; font-weight: 700; word-break: break-word; box-sizing: border-box;">
                        📍 ${serviceArea}
                      </div>
                    </div>

                  </td>
                </tr>
              </table>

              <!-- Next Steps Box -->
              <div style="background-color: #F0FDFA; border: 1px solid #99F6E4; border-radius: 12px; padding: 14px 16px; margin-bottom: 18px;">
                <h4 style="margin: 0 0 8px 0; color: #0F766E; font-size: 13.5px; font-weight: 700;">
                  Next Steps to Get Started:
                </h4>
                <ol style="margin: 0; padding-left: 18px; color: #115E59; font-size: 12.5px; line-height: 1.65;">
                  <li style="margin-bottom: 4px;">Open the <strong>SwasthyaSetu Mobile App</strong> on your phone.</li>
                  <li style="margin-bottom: 4px;">Enter your <strong>Worker ID</strong> (<code style="background-color: #CCFBF1; padding: 1px 5px; border-radius: 4px; font-family: monospace;">${workerId}</code>) or registered email.</li>
                  <li style="margin-bottom: 4px;">Enter your password and tap <strong>Sign In to Field App</strong>.</li>
                  <li>Your assigned household cases and maternal visits will sync automatically.</li>
                </ol>
              </div>

              <p style="font-size: 12.5px; color: #64748B; line-height: 1.5; margin: 0;">
                For security, please do not share your credentials with anyone. If you have questions regarding your ward allocation, please contact your District Field Coordinator.
              </p>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="background-color: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 16px; text-align: center; font-size: 11.5px; color: #94A3B8; line-height: 1.5;">
              <strong style="color: #475569;">SwasthyaSetu Community Health Administration</strong><br>
              Digital Public Health Operations & ASHA Field Management Platform<br>
              This is an automated operational notification.
            </td>
          </tr>

        </table>

      </td>
    </tr>
  </table>

</body>
</html>
    `;

    console.log(`[SMTP] Sending approval email to ${to.trim()} for worker ${workerId}...`);
    const info = await transporter.sendMail({
      from: smtpFrom,
      to: to.trim(),
      replyTo: smtpUser,
      subject: `🎉 Application Approved: Your SwasthyaSetu Worker ID is ${workerId}`,
      text: `Hello ${workerName},\n\nYour SwasthyaSetu application has been approved!\n\nOfficial Worker ID: ${workerId}\nLogin Email: ${to.trim()}\nPassword: ${password || '(Your registered password)'}\nAssigned Ward: ${serviceArea}\nDesignation: ${designation || 'ASHA Health Worker'}\n\nPlease open the SwasthyaSetu app and sign in with your credentials.\n\n- SwasthyaSetu Health Administration`,
      html: htmlContent,
    });

    console.log(`[SMTP] ✅ Approval email successfully dispatched to ${to}: MessageId=${info.messageId}`);
    return { success: true };
  } catch (error: any) {
    console.error(`[SMTP] ❌ Failed to send approval email to ${to}:`, error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Diagnostic helper to verify SMTP credentials and server connectivity.
 */
export async function verifySmtpConnection(): Promise<{ success: boolean; error?: string; user?: string }> {
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPassRaw = process.env.SMTP_PASS?.trim();
  const smtpPass = smtpPassRaw ? smtpPassRaw.replace(/\s+/g, '') : '';

  if (!smtpUser || !smtpPass) {
    return { success: false, error: 'SMTP_USER or SMTP_PASS is missing in admin-portal/.env' };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
      connectionTimeout: 10000,
    });

    await transporter.verify();
    return { success: true, user: smtpUser };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
