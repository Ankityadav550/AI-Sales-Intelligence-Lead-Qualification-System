import { NextRequest, NextResponse } from "next/server";
import { dbRepository } from "@/lib/database/repository";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const lead = await dbRepository.getLeadById(id);
    if (!lead) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    return NextResponse.json({
      leadId: lead.id,
      processing_status: lead.processing_status,
      is_demo: lead.is_demo,
      analysis: {
        score: lead.score,
        category: lead.category,
        company_summary: lead.company_summary,
        industry: lead.industry,
        products_services: lead.products_services,
        target_customers: lead.target_customers,
        company_size: lead.company_size,
        ai_automation_opportunities: lead.ai_automation_opportunities,
        business_fit: lead.business_fit,
        budget_assessment: lead.budget_assessment,
        requirement_analysis: lead.requirement_analysis,
        website_analysis: lead.website_analysis,
        recommended_solution: lead.recommended_solution,
        estimated_project_value: lead.estimated_project_value,
        confidence: lead.confidence,
        recommendation: lead.recommendation,
        reason_for_score: lead.reason_for_score,
      },
      raw_n8n_response: lead.raw_n8n_response,
    });
  } catch (error) {
    console.error("GET /api/leads/[id]/analysis error:", error);
    return NextResponse.json(
      { error: "Failed to retrieve lead analysis." },
      { status: 500 }
    );
  }
}
