import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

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
    const { request_id, action, approved_role, approved_department, review_notes, admin_password } = await req.json();
    if (!request_id || !action) {
      return new Response(JSON.stringify({ error: "request_id and action required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Get the admin user id from the authorization header
    const authHeader = req.headers.get("Authorization");
    let adminId = "";
    if (authHeader) {
      const token = authHeader.replace("Bearer ", "");
      const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${token}`,
        },
      });
      const userData = await userRes.json();
      adminId = userData.id;
    }

    // Fetch the registration request
    const reqRes = await fetch(
      `${supabaseUrl}/rest/v1/registration_requests?id=eq.${request_id}&select=*`,
      {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          "Content-Type": "application/json",
        },
      }
    );
    const requests = await reqRes.json();

    if (!requests || requests.length === 0) {
      return new Response(JSON.stringify({ error: "request_not_found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const regRequest = requests[0];

    if (regRequest.status !== "pending_approval") {
      return new Response(JSON.stringify({ error: "request_not_pending_approval" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!regRequest.is_email_verified) {
      return new Response(JSON.stringify({ error: "email_not_verified" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "reject") {
      // Update request as rejected
      await fetch(
        `${supabaseUrl}/rest/v1/registration_requests?id=eq.${request_id}`,
        {
          method: "PATCH",
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: "rejected",
            reviewed_by: adminId || null,
            review_notes: review_notes || null,
          }),
        }
      );

      return new Response(JSON.stringify({ success: true, action: "rejected" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "approve") {
      if (!admin_password) {
        return new Response(JSON.stringify({ error: "admin_password required for approval" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const finalRole = approved_role || regRequest.desired_role;
      const finalDept = approved_department || regRequest.desired_department;

      // Create the auth user via admin API
      const createUserRes = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
        method: "POST",
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: regRequest.email,
          password: admin_password,
          email_confirm: true,
          email_verified: true,
        }),
      });

      const createdUser = await createUserRes.json();

      if (!createUserRes.ok) {
        return new Response(JSON.stringify({ error: createdUser.msg || "failed_to_create_user" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const userId = createdUser.id;

      // Create profile
      await fetch(`${supabaseUrl}/rest/v1/profiles`, {
        method: "POST",
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          "Content-Type": "application/json",
          Prefer: "return=representation",
        },
        body: JSON.stringify({
          id: userId,
          email: regRequest.email,
          full_name: regRequest.full_name,
          role: finalRole,
          department: finalDept || null,
        }),
      });

      // Update registration request as approved
      await fetch(
        `${supabaseUrl}/rest/v1/registration_requests?id=eq.${request_id}`,
        {
          method: "PATCH",
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: "approved",
            reviewed_by: adminId || null,
            approved_role: finalRole,
            approved_department: finalDept || null,
            review_notes: review_notes || null,
          }),
        }
      );

      return new Response(JSON.stringify({ success: true, action: "approved", user_id: userId }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "invalid action, use approve or reject" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
