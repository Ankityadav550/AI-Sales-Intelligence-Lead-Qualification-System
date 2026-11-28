import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import http from "node:http";
import test from "node:test";

function requestRaw(url, method = "GET", body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const data = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: parsed.hostname,
        port: parsed.port,
        path: parsed.pathname + parsed.search,
        method,
        headers: {
          "Content-Type": "application/json",
          ...headers,
          ...(data ? { "Content-Length": Buffer.byteLength(data) } : {}),
        },
      },
      (res) => {
        let raw = "";
        res.on("data", (c) => (raw += c));
        res.on("end", () => {
          let json = null;
          try {
            json = JSON.parse(raw);
          } catch {
            // ignore non-JSON
          }
          resolve({
            status: res.statusCode,
            headers: res.headers,
            json,
            raw,
          });
        });
      }
    );
    req.on("error", reject);
    if (data) req.write(data);
    req.end();
  });
}

test("public website, admin auth protection, sanitized public intake, and n8n callback integration work end-to-end", async () => {
  const CALLBACK_SECRET = "test-callback-secret-2026";
  const ADMIN_SECRET = "test-admin-secret-2026";
  const capturedPayloads = [];

  const mockN8n = http.createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      try {
        capturedPayloads.push(JSON.parse(raw));
      } catch {
        // ignore
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          success: true,
          message: "Lead received successfully",
          status: "processing",
        })
      );
    });
  });

  await new Promise((resolve) => mockN8n.listen(4011, "127.0.0.1", resolve));

  const nextProc = spawn(
    "node",
    ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3021"],
    {
      env: {
        ...process.env,
        N8N_WEBHOOK_URL: "http://127.0.0.1:4011/webhook",
        APP_URL: "http://127.0.0.1:3021",
        N8N_CALLBACK_SECRET: CALLBACK_SECRET,
        ADMIN_API_SECRET: ADMIN_SECRET,
      },
      stdio: "ignore",
    }
  );

  const createdLeadIds = [];
  const adminHeaders = { "x-admin-secret": ADMIN_SECRET };

  try {
    let ready = false;
    for (let i = 0; i < 40; i++) {
      try {
        const up = await requestRaw("http://127.0.0.1:3021/");
        if (up.status === 200) {
          ready = true;
          break;
        }
      } catch {
        // wait
      }
      await new Promise((r) => setTimeout(r, 400));
    }
    assert.equal(ready, true, "Next.js server must start on 3021");

    // 1. Public pages render cleanly (HTTP 200)
    for (const path of ["/", "/services", "/about", "/contact", "/thank-you", "/privacy", "/admin/login"]) {
      const pageRes = await requestRaw(`http://127.0.0.1:3021${path}`);
      assert.equal(pageRes.status, 200, `Expected 200 for public route ${path}`);
    }

    // 2. Admin pages & APIs deny unauthenticated requests
    for (const adminPage of ["/dashboard", "/leads", "/analyze", "/workflow", "/analytics", "/activity", "/settings"]) {
      const redirectRes = await requestRaw(`http://127.0.0.1:3021${adminPage}`);
      assert.equal(redirectRes.status, 307, `Expected redirect to login for ${adminPage}`);
      assert.match(String(redirectRes.headers.location ?? ""), /\/admin\/login/);
    }

    for (const apiPath of ["/api/leads", "/api/dashboard/stats", "/api/dashboard/summary", "/api/dashboard/charts", "/api/dashboard/stream", "/api/analytics", "/api/activity", "/api/workflows/status"]) {
      const unauthApi = await requestRaw(`http://127.0.0.1:3021${apiPath}`);
      assert.equal(unauthApi.status, 401, `Expected 401 for unauthenticated ${apiPath}`);
    }

    // 3. Admin login issues signed HttpOnly session cookie
    const badLogin = await requestRaw(
      "http://127.0.0.1:3021/api/admin/auth/login",
      "POST",
      { password: "wrong-password" }
    );
    assert.equal(badLogin.status, 401);

    const goodLogin = await requestRaw(
      "http://127.0.0.1:3021/api/admin/auth/login",
      "POST",
      { password: ADMIN_SECRET }
    );
    assert.equal(goodLogin.status, 200);
    const setCookie = Array.isArray(goodLogin.headers["set-cookie"])
      ? goodLogin.headers["set-cookie"][0]
      : goodLogin.headers["set-cookie"];
    assert.ok(setCookie && setCookie.includes("ai_sales_admin_session="));
    const cookieHeader = setCookie.split(";")[0];

    const authedDashboard = await requestRaw(
      "http://127.0.0.1:3021/dashboard",
      "GET",
      null,
      { Cookie: cookieHeader }
    );
    assert.equal(authedDashboard.status, 200);

    // 4. Public /contact submission uses backend + n8n without exposing internal analysis
    const publicSubmit = await requestRaw(
      "http://127.0.0.1:3021/api/submit-lead",
      "POST",
      {
        name: "Public Agency Prospect",
        companyName: "Orbit Logistics",
        email: "prospect@orbitlogistics.example",
        contactNumber: "+91 9811112222",
        website: "https://example.com",
        industry: "E-commerce",
        budget: "₹3,00,000 – ₹5,00,000",
        timeline: "Within 30 days",
        requirement: "Automate inbound customer support and CRM lead routing workflows.",
      }
    );
    assert.equal(publicSubmit.status, 202);
    assert.equal(publicSubmit.json.success, true);
    assert.equal(publicSubmit.json.status, "accepted");
    assert.equal(publicSubmit.json.leadId, undefined);
    assert.equal(publicSubmit.json.executionId, undefined);
    assert.equal(publicSubmit.json.score, undefined);
    assert.equal(publicSubmit.json.category, undefined);
    assert.equal(publicSubmit.json.lead, undefined);
    assert.equal(publicSubmit.json.rawResponse, undefined);

    const publicPayloadToN8n = capturedPayloads.at(-1);
    assert.ok(publicPayloadToN8n?.leadId);
    createdLeadIds.push(publicPayloadToN8n.leadId);
    assert.match(publicPayloadToN8n.additionalInformation, /Industry: E-commerce/);
    assert.match(publicPayloadToN8n.additionalInformation, /Project Timeline: Within 30 days/);

    // Verify public lead appears in private Admin API
    const adminLeadsList = await requestRaw(
      "http://127.0.0.1:3021/api/leads",
      "GET",
      null,
      { Cookie: cookieHeader }
    );
    assert.equal(adminLeadsList.status, 200);
    assert.ok(
      adminLeadsList.json.items.some((l) => l.id === publicPayloadToN8n.leadId)
    );

    // 5. Admin lead submission -> saved as Processing with leadId for admin polling
    const submitRes = await requestRaw(
      "http://127.0.0.1:3021/api/submit-lead",
      "POST",
      {
        name: "Callback Integration Test",
        companyName: "PulseCloud AI",
        website: "https://example.com",
        email: "callback-test@example.com",
        contactNumber: "+91 9800000001",
        budget: "350000",
        requirement: "End-to-end AI sales qualification and CRM automation",
      },
      adminHeaders
    );
    assert.equal(submitRes.status, 202);
    assert.equal(submitRes.json.success, true);
    assert.equal(submitRes.json.status, "processing");
    const createdLeadId = submitRes.json.leadId;
    assert.ok(createdLeadId);
    createdLeadIds.push(createdLeadId);
    assert.equal(capturedPayloads.at(-1).leadId, createdLeadId);

    // 6. Callback without x-callback-secret -> 401
    const unauthRes = await requestRaw(
      "http://127.0.0.1:3021/api/webhooks/n8n",
      "POST",
      {
        leadId: createdLeadId,
        processingStatus: "completed",
        score: 9,
        category: "HOT",
      }
    );
    assert.equal(unauthRes.status, 401);

    // 7. Callback with placeholder leadId -> 404
    const missingRes = await requestRaw(
      "http://127.0.0.1:3021/api/webhooks/n8n",
      "POST",
      {
        leadId: "YOUR_DATABASE_LEAD_ID",
        processingStatus: "completed",
        score: 9,
        category: "HOT",
      },
      { "x-callback-secret": CALLBACK_SECRET }
    );
    assert.equal(missingRes.status, 404);

    // 8. Valid completed callback -> updates lead in DB
    const cbRes = await requestRaw(
      "http://127.0.0.1:3021/api/webhooks/n8n",
      "POST",
      {
        leadId: createdLeadId,
        executionId: submitRes.json.executionId,
        processingStatus: "completed",
        score: 9,
        category: "HOT",
        companySummary: "B2B SaaS workflow intelligence platform.",
        industry: "SaaS",
        productsServices: ["AI Qualification", "CRM Sync"],
        targetCustomers: "B2B Sales Teams",
        companySize: "Medium Business",
        aiAutomationOpportunities: ["Automated SDR", "Lead Routing"],
        businessFit: "Strong fit for AI automation.",
        budgetAssessment: "₹3,50,000 supports full implementation.",
        requirementAnalysis: "Clear and technically feasible.",
        websiteAnalysis: "Professional online presence.",
        recommendedSolution: "Autonomous AI SDR + HubSpot Pipeline",
        estimatedProjectValue: "₹2,50,000 - ₹3,50,000",
        confidence: 0.94,
        recommendation: "Schedule discovery call within 24 hours.",
        reasonForScore: "Strong budget, active SaaS site, clear requirements.",
      },
      { "x-callback-secret": CALLBACK_SECRET }
    );

    assert.equal(cbRes.status, 200);
    assert.equal(cbRes.json.success, true);
    assert.equal(cbRes.json.duplicate, false);
    assert.equal(cbRes.json.lead.id, createdLeadId);
    assert.equal(cbRes.json.lead.processing_status, "Completed");
    assert.equal(cbRes.json.lead.score, 9);
    assert.equal(cbRes.json.lead.category, "HOT");
    assert.equal(cbRes.json.lead.industry, "SaaS");
    assert.equal(
      cbRes.json.lead.recommended_solution,
      "Autonomous AI SDR + HubSpot Pipeline"
    );

    // 9. Authenticated polling endpoint returns persisted updated lead
    const pollRes = await requestRaw(
      `http://127.0.0.1:3021/api/leads/${createdLeadId}?poll=1`,
      "GET",
      null,
      { Cookie: cookieHeader }
    );
    assert.equal(pollRes.status, 200);
    assert.equal(pollRes.json.status, "completed");
    assert.equal(pollRes.json.score, 9);
    assert.equal(pollRes.json.category, "HOT");
    assert.equal(
      pollRes.json.lead.company_summary,
      "B2B SaaS workflow intelligence platform."
    );
    assert.equal(
      pollRes.json.lead.reason_for_score,
      "Strong budget, active SaaS site, clear requirements."
    );

    // 10. Duplicate callback is idempotent and does not create another lead
    const dupRes = await requestRaw(
      "http://127.0.0.1:3021/api/webhooks/n8n",
      "POST",
      {
        leadId: createdLeadId,
        executionId: submitRes.json.executionId,
        processingStatus: "completed",
        score: 9,
        category: "HOT",
      },
      { "x-callback-secret": CALLBACK_SECRET }
    );
    assert.equal(dupRes.status, 200);
    assert.equal(dupRes.json.duplicate, true);

    // 11. Independent dashboard widget endpoints reflect real updated counts
    const [summaryRes, chartsRes] = await Promise.all([
      requestRaw("http://127.0.0.1:3021/api/dashboard/summary", "GET", null, { Cookie: cookieHeader }),
      requestRaw("http://127.0.0.1:3021/api/dashboard/charts", "GET", null, { Cookie: cookieHeader }),
    ]);
    assert.equal(summaryRes.status, 200);
    assert.ok(summaryRes.json.totalLeads >= 2);
    assert.ok(summaryRes.json.hotLeads >= 1);
    assert.equal(chartsRes.status, 200);
    assert.ok(Array.isArray(chartsRes.json.categoryDistribution));
  } finally {
    for (const id of createdLeadIds) {
      await requestRaw(
        `http://127.0.0.1:3021/api/leads/${id}`,
        "DELETE",
        null,
        adminHeaders
      ).catch(() => {});
    }
    nextProc.kill();
    mockN8n.close();
  }
});
