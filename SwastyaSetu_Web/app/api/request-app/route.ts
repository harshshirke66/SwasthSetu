import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

interface RequestAppPayload {
  fullName?: string;
  email?: string;
  mobile?: string;
  role?: string;
  appChoice?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getSmtpConfig() {
  const user = process.env.SMTP_USER?.trim();
  const passRaw = process.env.SMTP_PASS?.trim();
  const pass = passRaw ? passRaw.replace(/\s+/g, "") : "";
  if (!user || !pass) return null;

  const from =
    process.env.SMTP_FROM?.trim() ||
    `"SwasthSetu Health Administration" <${user}>`;
  const notifyTo = process.env.NOTIFY_EMAIL?.trim() || "shirkeharsh6@gmail.com";

  return { user, pass, from, notifyTo };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as RequestAppPayload;

    const fullName = body.fullName?.trim() || "";
    const email = body.email?.trim() || "";
    const mobile = body.mobile?.replace(/\D/g, "") || "";
    const role = body.role?.trim() || "Hackathon Judge / Tech Evaluator";
    const appChoice = body.appChoice?.trim() || "Both Apps (Citizen + ASHA Worker)";

    if (!fullName || fullName.length < 2) {
      return NextResponse.json(
        { success: false, error: "Please enter your full name." },
        { status: 400 }
      );
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (!/^\d{10}$/.test(mobile)) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid 10-digit mobile number." },
        { status: 400 }
      );
    }

    const smtp = getSmtpConfig();
    if (!smtp) {
      return NextResponse.json(
        {
          success: false,
          error: "SMTP configuration is missing on the server.",
        },
        { status: 500 }
      );
    }

    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: {
        user: smtp.user,
        pass: smtp.pass,
      },
      connectionTimeout: 15000,
      greetingTimeout: 15000,
      socketTimeout: 20000,
    });

    const submittedAt = new Date().toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "short",
    });

    const safeName = escapeHtml(fullName);
    const safeEmail = escapeHtml(email);
    const safeMobile = escapeHtml(mobile);
    const safeRole = escapeHtml(role);
    const safeAppChoice = escapeHtml(appChoice);

    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>New SwasthSetu App Build Request</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px;background-color:#f1f5f9;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr>
            <td style="background:linear-gradient(135deg,#042f2e 0%,#0d9488 100%);padding:24px 20px;text-align:center;color:#ffffff;">
              <div style="display:inline-block;background-color:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.28);padding:4px 12px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;color:#ccfbf1;margin-bottom:8px;">
                SwasthSetu Web Portal
              </div>
              <h1 style="margin:0;font-size:20px;font-weight:800;color:#ffffff;">
                New Mobile App Build Request
              </h1>
              <p style="margin:6px 0 0 0;font-size:13px;color:#ccfbf1;">
                Someone requested early testing access via "Try Mobile Apps"
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 22px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;border-collapse:collapse;">
                <tr style="background-color:#f8fafc;">
                  <td style="padding:10px 14px;font-size:12px;font-weight:700;color:#64748b;width:38%;border-bottom:1px solid #e2e8f0;">Full Name</td>
                  <td style="padding:10px 14px;font-size:14px;font-weight:700;color:#0f172a;border-bottom:1px solid #e2e8f0;">${safeName}</td>
                </tr>
                <tr>
                  <td style="padding:10px 14px;font-size:12px;font-weight:700;color:#64748b;border-bottom:1px solid #e2e8f0;">Email Address</td>
                  <td style="padding:10px 14px;font-size:14px;color:#0d9488;font-weight:600;border-bottom:1px solid #e2e8f0;">${safeEmail}</td>
                </tr>
                <tr style="background-color:#f8fafc;">
                  <td style="padding:10px 14px;font-size:12px;font-weight:700;color:#64748b;border-bottom:1px solid #e2e8f0;">Mobile Number</td>
                  <td style="padding:10px 14px;font-size:14px;font-weight:600;color:#0f172a;border-bottom:1px solid #e2e8f0;">+91 ${safeMobile}</td>
                </tr>
                <tr>
                  <td style="padding:10px 14px;font-size:12px;font-weight:700;color:#64748b;border-bottom:1px solid #e2e8f0;">Role / Organization</td>
                  <td style="padding:10px 14px;font-size:14px;color:#0f172a;border-bottom:1px solid #e2e8f0;">${safeRole}</td>
                </tr>
                <tr style="background-color:#f0fdfa;">
                  <td style="padding:10px 14px;font-size:12px;font-weight:700;color:#0f766e;border-bottom:1px solid #ccfbf1;">Requested App(s)</td>
                  <td style="padding:10px 14px;font-size:14px;font-weight:700;color:#042f2e;border-bottom:1px solid #ccfbf1;">${safeAppChoice}</td>
                </tr>
                <tr>
                  <td style="padding:10px 14px;font-size:12px;font-weight:700;color:#64748b;">Submitted At</td>
                  <td style="padding:10px 14px;font-size:13px;color:#475569;">${submittedAt} IST</td>
                </tr>
              </table>

              <p style="margin:18px 0 0 0;font-size:12.5px;color:#64748b;line-height:1.5;">
                Tip: You can reply directly to this email to send the APK link to <strong>${safeEmail}</strong>.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
    `;

    await transporter.sendMail({
      from: smtp.from,
      to: smtp.notifyTo,
      replyTo: email,
      subject: `📱 New App Build Request: ${fullName} (${role})`,
      text: `New SwasthSetu Mobile App Build Request\n\nFull Name: ${fullName}\nEmail: ${email}\nMobile: +91 ${mobile}\nRole: ${role}\nRequested App(s): ${appChoice}\nSubmitted At: ${submittedAt} IST`,
      html: htmlContent,
    });

    return NextResponse.json({
      success: true,
      message: "Your request has been sent! We will share the test build link to your email shortly.",
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to send request email.";
    console.error("[SMTP] Request App Error:", message);
    return NextResponse.json(
      {
        success: false,
        error: "Unable to send your request right now. Please try again shortly.",
      },
      { status: 500 }
    );
  }
}
