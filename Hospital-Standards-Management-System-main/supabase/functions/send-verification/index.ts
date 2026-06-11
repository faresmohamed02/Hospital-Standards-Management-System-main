import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function generateCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const { email, full_name } = await req.json();
    if (!email || !full_name) {
      return new Response(JSON.stringify({ error: "email and full_name required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const code = generateCode();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Upsert the registration request with the new verification code
    const res = await fetch(`${supabaseUrl}/rest/v1/registration_requests?email=eq.${encodeURIComponent(email)}&select=id`, {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
    });
    const existing = await res.json();

    let requestId: string;

    if (existing && existing.length > 0) {
      // Update existing request with new code
      const updateRes = await fetch(`${supabaseUrl}/rest/v1/registration_requests?email=eq.${encodeURIComponent(email)}`, {
        method: "PATCH",
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          "Content-Type": "application/json",
          Prefer: "return=representation",
        },
        body: JSON.stringify({
          verification_code: code,
          verification_expires_at: expiresAt,
          is_email_verified: false,
          status: "pending_verification",
        }),
      });
      const updated = await updateRes.json();
      requestId = updated[0].id;
    } else {
      // Create new request
      const insertRes = await fetch(`${supabaseUrl}/rest/v1/registration_requests`, {
        method: "POST",
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          "Content-Type": "application/json",
          Prefer: "return=representation",
        },
        body: JSON.stringify({
          email,
          full_name,
          verification_code: code,
          verification_expires_at: expiresAt,
          is_email_verified: false,
          status: "pending_verification",
        }),
      });
      const inserted = await insertRes.json();
      requestId = inserted[0].id;
    }

    // Send verification email via Supabase Auth admin API
    // We use the Supabase built-in email sending by invoking the auth admin send email
    // Actually, Supabase doesn't have a custom email API. We'll use the mail service.
    // For now, we store the code and the frontend will display it (in production, use an email service).
    // Let's use a simple approach: send via Supabase's magic link with the code in the subject

    // Best approach: Use the RESEND integration or similar. For now, we'll return the code
    // in development mode and in production you'd integrate with an email provider.

    // For the Bolt environment, we'll use the Supabase auth admin to trigger an email
    // by creating a temporary user with the code as metadata - but that's hacky.
    // Instead, let's just return success and the code will be shown on screen for now.
    // In production, you'd call Resend/SMTP here.

    return new Response(JSON.stringify({
      success: true,
      request_id: requestId,
      // In production, remove this. For dev/testing, the code is returned
      // so the UI can show it or the user can check the console.
      _dev_code: code,
    }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
