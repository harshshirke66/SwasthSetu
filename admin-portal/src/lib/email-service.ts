import nodemailer from 'nodemailer';

export type WorkerApprovalEmailParams = {
  to: string;
  workerName: string;
  workerId: string;
  password?: string;
  serviceArea: string;
  designation?: string;
};

export type AssignmentEmailDetails = {
  patientName: string;
  householdName: string;
  householdPhone: string;
  address: string;
  village: string;
  serviceArea: string;
  services: string[];
  preferredDate?: string | null;
  preferredTime?: string | null;
  priority?: string | null;
  workerName: string;
  workerOfficialId: string;
  workerPhone: string;
  workerEmail: string;
  workerDesignation?: string | null;
  userEmail?: string | null;
};

type SmtpConfig = {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
};

function getSmtpConfig(): SmtpConfig | null {
  const user = process.env.SMTP_USER?.trim();
  const passRaw = process.env.SMTP_PASS?.trim();
  const pass = passRaw ? passRaw.replace(/\s+/g, '') : '';
  if (!user || !pass) return null;

  const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const port = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 465;
  const secure = process.env.SMTP_SECURE !== undefined ? process.env.SMTP_SECURE === 'true' : port === 465;

  let from = process.env.SMTP_FROM?.trim();
  // When using Gmail SMTP, Google requires the sender to match the authenticated account.
  // Using an unverified custom domain like notifications@swasthsetu.gov.in causes SPF/DMARC failure.
  if (!from || (user.endsWith('@gmail.com') && from.includes('@swasthsetu.gov.in'))) {
    from = `"SwasthSetu Health Administration" <${user}>`;
  }

  return { host, port, secure, user, pass, from };
}

function createTransporter(config: SmtpConfig) {
  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
  });
}

function formatServices(services: string[]): string {
  return services.length > 0 ? services.join(', ') : 'General health visit';
}

function formatSlot(date?: string | null, time?: string | null): string {
  const d = date?.trim() || 'To be confirmed';
  const t = time?.trim();
  return t ? `${d} · ${t}` : d;
}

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

  const smtp = getSmtpConfig();
  if (!smtp) {
    const errorMsg = 'SMTP credentials not properly configured. Ensure SMTP_USER and SMTP_PASS are set in .env';
    console.warn('\n======================================================');
    console.warn(`⚠️  [SMTP Notice] ${errorMsg}`);
    console.warn(`Target Worker: ${workerName} <${to}> | ID: ${workerId}`);
    console.warn('======================================================\n');
    return { success: false, error: errorMsg };
  }

  const { user: smtpUser, from: smtpFrom } = smtp;

  try {
    console.log(`[SMTP] Initializing secure connection to smtp.gmail.com:465 for ${smtpUser}...`);
    const transporter = createTransporter(smtp);

    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Application Approved - SwasthSetu</title>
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
                  <li style="margin-bottom: 4px;">Open the <strong>SwasthSetu Mobile App</strong> on your phone.</li>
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
              <strong style="color: #475569;">SwasthSetu Community Health Administration</strong><br>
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
      subject: `🎉 Application Approved: Your SwasthSetu Worker ID is ${workerId}`,
      text: `Hello ${workerName},\n\nYour SwasthSetu application has been approved!\n\nOfficial Worker ID: ${workerId}\nLogin Email: ${to.trim()}\nPassword: ${password || '(Your registered password)'}\nAssigned Ward: ${serviceArea}\nDesignation: ${designation || 'ASHA Health Worker'}\n\nPlease open the SwasthSetu app and sign in with your credentials.\n\n- SwasthSetu Health Administration`,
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
 * Email to the ASHA worker when they are assigned a household visit.
 */
export async function sendWorkerAssignmentEmail(
  details: AssignmentEmailDetails
): Promise<{ success: boolean; error?: string; skipped?: boolean }> {
  const workerTo = details.workerEmail?.trim();
  if (!workerTo) {
    console.warn('[SMTP] Worker has no email on file — skipping worker assignment email');
    return { success: false, skipped: true, error: 'Worker email not registered' };
  }

  const smtp = getSmtpConfig();
  if (!smtp) {
    return { success: false, error: 'SMTP credentials not configured' };
  }

  const isFollowUp = details.services.some((s) => /follow-?up/i.test(String(s)));
  const services = formatServices(details.services);
  const slot = formatSlot(details.preferredDate, details.preferredTime);
  const priority = details.priority || 'NORMAL';
  const headerEyebrow = isFollowUp ? 'Follow-up Visit Scheduled' : 'Field Assignment Notice';
  const headerTitle = isFollowUp ? 'Return Visit Assigned to You' : 'New Household Visit Assigned';
  const intro = isFollowUp
    ? `A follow-up visit for <strong>${details.patientName}</strong> is scheduled on <strong>${details.preferredDate || 'the planned date'}</strong>. Open the Worker app — this case is already assigned to you.`
    : 'District Health Administration has assigned you a doorstep visit. Please open the SwasthSetu Worker app, confirm the case, and complete the household checkup.';

  const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#F1F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:16px 8px;background:#F1F5F9;">
    <tr><td align="center">
      <table role="presentation" width="100%" style="max-width:520px;background:#FFFFFF;border-radius:16px;border:1px solid #E2E8F0;overflow:hidden;">
        <tr>
          <td style="background:linear-gradient(135deg,#042625 0%,#0F766E 100%);padding:24px 18px;color:#FFFFFF;text-align:center;">
            <div style="font-size:11px;font-weight:700;letter-spacing:0.5px;color:#5EEAD4;text-transform:uppercase;margin-bottom:8px;">${headerEyebrow}</div>
            <h1 style="margin:0;font-size:20px;font-weight:800;color:#FFFFFF;">${headerTitle}</h1>
          </td>
        </tr>
        <tr>
          <td style="padding:22px 18px;">
            <p style="margin:0 0 12px;font-size:15px;font-weight:700;color:#0F172A;">Dear ${details.workerName},</p>
            <p style="margin:0 0 16px;font-size:13.5px;color:#475569;line-height:1.6;">
              ${intro}
            </p>
            <table role="presentation" width="100%" style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;margin-bottom:16px;">
              <tr><td style="padding:14px 16px;">
                <div style="font-size:11px;font-weight:800;color:#64748B;text-transform:uppercase;margin-bottom:8px;">Visit Details</div>
                <p style="margin:0 0 6px;font-size:13px;color:#0F172A;"><strong>Patient:</strong> ${details.patientName}</p>
                <p style="margin:0 0 6px;font-size:13px;color:#0F172A;"><strong>Household:</strong> ${details.householdName} · ${details.householdPhone}</p>
                <p style="margin:0 0 6px;font-size:13px;color:#0F172A;"><strong>Address:</strong> ${details.address}, ${details.village}</p>
                <p style="margin:0 0 6px;font-size:13px;color:#0F172A;"><strong>Ward:</strong> ${details.serviceArea}</p>
                <p style="margin:0 0 6px;font-size:13px;color:#0F172A;"><strong>Services:</strong> ${services}</p>
                <p style="margin:0 0 6px;font-size:13px;color:#0F172A;"><strong>Preferred slot:</strong> ${slot}</p>
                <p style="margin:0;font-size:13px;color:#0F172A;"><strong>Priority:</strong> ${priority}</p>
              </td></tr>
            </table>
            <p style="margin:0;font-size:12.5px;color:#64748B;line-height:1.5;">
              Login with Worker ID <strong>${details.workerOfficialId}</strong> in the Worker app to view this case under Assigned Visits${isFollowUp ? ' (Follow-up)' : ''}.
            </p>
          </td>
        </tr>
        <tr>
          <td style="background:#F8FAFC;border-top:1px solid #E2E8F0;padding:14px;text-align:center;font-size:11px;color:#94A3B8;">
            SwasthSetu Community Health Administration · Automated assignment notice
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  try {
    const transporter = createTransporter(smtp);
    await transporter.sendMail({
      from: smtp.from,
      to: workerTo,
      replyTo: smtp.user,
      subject: isFollowUp
        ? `Follow-up visit: ${details.patientName} · ${details.preferredDate || details.village}`
        : `New visit assigned: ${details.patientName} · ${details.village}`,
      text: isFollowUp
        ? `Dear ${details.workerName},\n\nA follow-up visit is scheduled for you.\n\nPatient: ${details.patientName}\nDue date: ${details.preferredDate || 'TBD'}\nSlot: ${slot}\nHousehold: ${details.householdName} (${details.householdPhone})\nAddress: ${details.address}, ${details.village}\nServices: ${services}\nPriority: ${priority}\n\nOpen the SwasthSetu Worker app (ID ${details.workerOfficialId}) — this follow-up is already assigned to you.\n\n- SwasthSetu Health Administration`
        : `Dear ${details.workerName},\n\nYou have been assigned a household visit.\n\nPatient: ${details.patientName}\nHousehold: ${details.householdName} (${details.householdPhone})\nAddress: ${details.address}, ${details.village}\nWard: ${details.serviceArea}\nServices: ${services}\nPreferred slot: ${slot}\nPriority: ${priority}\n\nOpen the SwasthSetu Worker app (ID ${details.workerOfficialId}) to confirm and complete this visit.\n\n- SwasthSetu Health Administration`,
      html: htmlContent,
    });
    console.log(`[SMTP] ✅ Worker assignment email sent to ${workerTo}`);
    return { success: true };
  } catch (error: any) {
    console.error(`[SMTP] ❌ Worker assignment email failed:`, error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Email to the citizen/user when an ASHA worker is assigned to their request.
 */
export async function sendUserAssignmentEmail(
  details: AssignmentEmailDetails
): Promise<{ success: boolean; error?: string; skipped?: boolean }> {
  const to = details.userEmail?.trim();
  if (!to) {
    console.warn('[SMTP] User has no email on file — skipping citizen assignment email');
    return { success: false, skipped: true, error: 'User email not registered' };
  }

  const smtp = getSmtpConfig();
  if (!smtp) {
    return { success: false, error: 'SMTP credentials not configured' };
  }

  const isFollowUp = details.services.some((s) => /follow-?up/i.test(String(s)));
  const services = formatServices(details.services);
  const slot = formatSlot(details.preferredDate, details.preferredTime);
  const designation = details.workerDesignation || 'ASHA Health Worker';
  const headerEyebrow = isFollowUp ? 'Follow-up Confirmation' : 'Visit Confirmation';
  const headerTitle = isFollowUp ? 'Follow-up Visit Booked' : 'Health Worker Assigned';
  const intro = isFollowUp
    ? `Your ASHA worker <strong>${details.workerName}</strong> will return for a follow-up visit for <strong>${details.patientName}</strong> on <strong>${details.preferredDate || 'the scheduled date'}</strong>.`
    : `Good news — a verified ASHA health worker has been assigned for <strong>${details.patientName}</strong>'s doorstep visit request.`;

  const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#F1F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:16px 8px;background:#F1F5F9;">
    <tr><td align="center">
      <table role="presentation" width="100%" style="max-width:520px;background:#FFFFFF;border-radius:16px;border:1px solid #E2E8F0;overflow:hidden;">
        <tr>
          <td style="background:linear-gradient(135deg,#042625 0%,#0F766E 100%);padding:24px 18px;color:#FFFFFF;text-align:center;">
            <div style="font-size:11px;font-weight:700;letter-spacing:0.5px;color:#5EEAD4;text-transform:uppercase;margin-bottom:8px;">${headerEyebrow}</div>
            <h1 style="margin:0;font-size:20px;font-weight:800;color:#FFFFFF;">${headerTitle}</h1>
          </td>
        </tr>
        <tr>
          <td style="padding:22px 18px;">
            <p style="margin:0 0 12px;font-size:15px;font-weight:700;color:#0F172A;">Dear ${details.householdName},</p>
            <p style="margin:0 0 16px;font-size:13.5px;color:#475569;line-height:1.6;">
              ${intro}
            </p>
            <table role="presentation" width="100%" style="background:#F0FDFA;border:1px solid #99F6E4;border-radius:12px;margin-bottom:16px;">
              <tr><td style="padding:14px 16px;">
                <div style="font-size:11px;font-weight:800;color:#0F766E;text-transform:uppercase;margin-bottom:8px;">Assigned Worker</div>
                <p style="margin:0 0 6px;font-size:13px;color:#0F172A;"><strong>Name:</strong> ${details.workerName}</p>
                <p style="margin:0 0 6px;font-size:13px;color:#0F172A;"><strong>Designation:</strong> ${designation}</p>
                <p style="margin:0 0 6px;font-size:13px;color:#0F172A;"><strong>Worker ID:</strong> ${details.workerOfficialId}</p>
                <p style="margin:0;font-size:13px;color:#0F172A;"><strong>Contact:</strong> ${details.workerPhone}</p>
              </td></tr>
            </table>
            <table role="presentation" width="100%" style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;margin-bottom:16px;">
              <tr><td style="padding:14px 16px;">
                <div style="font-size:11px;font-weight:800;color:#64748B;text-transform:uppercase;margin-bottom:8px;">Your Request</div>
                <p style="margin:0 0 6px;font-size:13px;color:#0F172A;"><strong>Patient:</strong> ${details.patientName}</p>
                <p style="margin:0 0 6px;font-size:13px;color:#0F172A;"><strong>Services:</strong> ${services}</p>
                <p style="margin:0 0 6px;font-size:13px;color:#0F172A;"><strong>Preferred slot:</strong> ${slot}</p>
                <p style="margin:0;font-size:13px;color:#0F172A;"><strong>Visit address:</strong> ${details.address}, ${details.village}</p>
              </td></tr>
            </table>
            <p style="margin:0;font-size:12.5px;color:#64748B;line-height:1.5;">
              ${isFollowUp
                ? 'Track this follow-up under Visits in the SwasthSetu User app. Keep your phone reachable on the scheduled date.'
                : 'You can track this visit in the SwasthSetu User app under Visits. Please keep your phone reachable so the worker can coordinate arrival.'}
            </p>
          </td>
        </tr>
        <tr>
          <td style="background:#F8FAFC;border-top:1px solid #E2E8F0;padding:14px;text-align:center;font-size:11px;color:#94A3B8;">
            SwasthSetu Community Health Administration · Automated assignment notice
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  try {
    const transporter = createTransporter(smtp);
    await transporter.sendMail({
      from: smtp.from,
      to,
      replyTo: smtp.user,
      subject: isFollowUp
        ? `Follow-up booked: ${details.workerName} will visit ${details.patientName} on ${details.preferredDate || 'scheduled date'}`
        : `Worker assigned for ${details.patientName}'s health visit`,
      text: isFollowUp
        ? `Dear ${details.householdName},\n\nA follow-up visit is booked for ${details.patientName}.\n\nWorker: ${details.workerName} (${designation})\nWorker ID: ${details.workerOfficialId}\nWorker phone: ${details.workerPhone}\nDue date: ${details.preferredDate || 'TBD'}\nSlot: ${slot}\nServices: ${services}\nAddress: ${details.address}, ${details.village}\n\nTrack this in the SwasthSetu User app under Visits.\n\n- SwasthSetu Health Administration`
        : `Dear ${details.householdName},\n\nA health worker has been assigned for ${details.patientName}'s doorstep visit.\n\nWorker: ${details.workerName} (${designation})\nWorker ID: ${details.workerOfficialId}\nWorker phone: ${details.workerPhone}\n\nServices: ${services}\nPreferred slot: ${slot}\nAddress: ${details.address}, ${details.village}\n\nTrack this visit in the SwasthSetu User app.\n\n- SwasthSetu Health Administration`,
      html: htmlContent,
    });
    console.log(`[SMTP] ✅ User assignment email sent to ${to}`);
    return { success: true };
  } catch (error: any) {
    console.error(`[SMTP] ❌ User assignment email failed:`, error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Notify both worker and citizen when an appointment is assigned.
 */
export async function notifyAssignmentParties(
  details: AssignmentEmailDetails
): Promise<{
  worker: { success: boolean; error?: string; skipped?: boolean };
  user: { success: boolean; error?: string; skipped?: boolean };
}> {
  const [worker, user] = await Promise.all([
    sendWorkerAssignmentEmail(details),
    sendUserAssignmentEmail(details),
  ]);
  return { worker, user };
}

/**
 * Diagnostic helper to verify SMTP credentials and server connectivity.
 */
export async function verifySmtpConnection(): Promise<{
  success: boolean;
  error?: string;
  user?: string;
  host?: string;
  port?: number;
}> {
  const smtp = getSmtpConfig();
  if (!smtp) {
    return { success: false, error: 'SMTP_USER or SMTP_PASS is missing in admin-portal/.env' };
  }

  try {
    const transporter = createTransporter(smtp);
    await transporter.verify();
    return { success: true, user: smtp.user, host: smtp.host, port: smtp.port };
  } catch (error: any) {
    // If port 465 failed on Gmail, attempt port 587 with STARTTLS as fallback
    if (smtp.host === 'smtp.gmail.com' && smtp.port === 465 && !/BadCredentials|535/i.test(error.message)) {
      try {
        const fallbackTransporter = nodemailer.createTransport({
          host: 'smtp.gmail.com',
          port: 587,
          secure: false,
          auth: { user: smtp.user, pass: smtp.pass },
          connectionTimeout: 10000,
        });
        await fallbackTransporter.verify();
        return { success: true, user: smtp.user, host: smtp.host, port: 587 };
      } catch (fallbackError: any) {
        return { success: false, error: fallbackError.message };
      }
    }
    return { success: false, error: error.message };
  }
}
