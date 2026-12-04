import { NextResponse } from "next/server";
import { getPublicPortfolio } from "@/lib/public-portfolio";

export async function GET() {
  try {
    const portfolio = await getPublicPortfolio();
    return NextResponse.json(portfolio);
  } catch (error) {
    console.error("Failed to fetch public portfolio:", error);
    return NextResponse.json(
      { error: "Failed to load portfolio" },
      { status: 500 }
    );
  }
}
