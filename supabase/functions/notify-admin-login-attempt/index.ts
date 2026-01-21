import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface LoginAttemptRequest {
  email: string;
  timestamp: string;
  adminEmail?: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, timestamp, adminEmail }: LoginAttemptRequest = await req.json();

    console.log(`Unregistered login attempt from: ${email} at ${timestamp}`);

    // Default admin email - can be configured
    const recipientEmail = adminEmail || "admin@pakturkmaarif.edu";

    const formattedDate = new Date(timestamp).toLocaleString('en-US', { 
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZoneName: 'short'
    });

    const emailHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; }
          .content { background: #f8fafc; padding: 30px; border: 1px solid #e2e8f0; }
          .alert-box { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 0 8px 8px 0; }
          .info-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          .info-table td { padding: 12px; border-bottom: 1px solid #e2e8f0; }
          .info-table td:first-child { font-weight: 600; color: #64748b; width: 40%; }
          .footer { background: #1e293b; color: #94a3b8; padding: 20px; text-align: center; border-radius: 0 0 10px 10px; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 style="margin: 0; font-size: 24px;">🔐 C&B Processor</h1>
            <p style="margin: 10px 0 0 0; opacity: 0.9;">Security Alert</p>
          </div>
          <div class="content">
            <div class="alert-box">
              <strong>⚠️ Unregistered User Login Attempt</strong>
              <p style="margin: 10px 0 0 0;">Someone tried to access the system but is not registered in User Definition.</p>
            </div>
            
            <h2 style="color: #1e40af; margin-top: 25px;">Attempt Details</h2>
            <table class="info-table">
              <tr>
                <td>Email Address</td>
                <td><strong>${email}</strong></td>
              </tr>
              <tr>
                <td>Timestamp</td>
                <td>${formattedDate}</td>
              </tr>
              <tr>
                <td>Status</td>
                <td><span style="color: #dc2626; font-weight: 600;">Access Denied</span></td>
              </tr>
            </table>

            <h2 style="color: #1e40af;">Recommended Actions</h2>
            <ol style="padding-left: 20px;">
              <li>Verify if this user should have access to the system</li>
              <li>If approved, add them to <strong>User Definition</strong> in the application</li>
              <li>Assign appropriate role (Admin, Manager, or User)</li>
              <li>Notify the user once access is granted</li>
            </ol>

            <p style="color: #64748b; font-size: 14px; margin-top: 25px;">
              This is an automated security notification from C&B Processor.
            </p>
          </div>
          <div class="footer">
            <p style="margin: 0;">C&B Processor - Compensation & Benefits Management System</p>
            <p style="margin: 5px 0 0 0;">This email was sent automatically. Please do not reply.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    // Send email using Resend API directly
    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "C&B Processor <onboarding@resend.dev>",
        to: [recipientEmail],
        subject: "🔒 Unregistered User Login Attempt - Action Required",
        html: emailHtml,
      }),
    });

    const emailResult = await emailResponse.json();
    console.log("Admin notification email sent successfully:", emailResult);

    return new Response(JSON.stringify({ success: true, emailResult }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error in notify-admin-login-attempt function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
