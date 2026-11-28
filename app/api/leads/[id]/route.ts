import { NextRequest, NextResponse } from "next/server";
import { dbRepository } from "@/lib/database/repository";
import { leadPatchSchema } from "@/lib/validation/lead";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const lead = await dbRepository.getLeadById(id);
    if (!lead) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }
    if (request.nextUrl.searchParams.get("poll") === "1") {
      console.info(
        `[poll] GET /api/leads/${id} -> status=${lead.processing_status} score=${lead.score ?? "null"} category=${lead.category ?? "pending"}`
      );
    }
    const [executions, allEmails, allActivities] = await Promise.all([
      dbRepository.listExecutions(100),
      dbRepository.listEmailLogs(),
      dbRepository.listActivities(100),
    ]);
    const execution = executions.find((e) => e.lead_id === id) ?? null;
    const emails = allEmails.filter((em) => em.lead_id === id);
    const activities = allActivities.filter((a) => a.lead_id === id);

    return NextResponse.json(
      {
        lead,
        status: lead.processing_status.toLowerCase(),
        category: lead.category ?? "pending",
        score: lead.score,
        execution,
        emails,
        activities,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        },
      }
    );
  } catch (error) {
    console.error("GET /api/leads/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to load lead details." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = leadPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid update payload." },
        { status: 400 }
      );
    }

    const updated = await dbRepository.updateLead(id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    return NextResponse.json({ lead: updated });
  } catch (error) {
    console.error("PATCH /api/leads/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update lead." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const adminSecret = process.env.ADMIN_API_SECRET?.trim();
    if (adminSecret) {
      const provided = request.headers.get("x-admin-secret")?.trim();
      if (provided !== adminSecret) {
        return NextResponse.json(
          { error: "Unauthorized to delete lead records." },
          { status: 401 }
        );
      }
    }

    const { id } = await context.params;
    const deleted = await dbRepository.deleteLead(id);
    if (!deleted) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error("DELETE /api/leads/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete lead." },
      { status: 500 }
    );
  }
}
