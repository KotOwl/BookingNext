import { NextResponse } from "next/server";
import { verifyToken, getAuthToken } from "@/lib/auth";

export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    email: string;
  };
}

export async function authenticateRequest(
  request: Request
): Promise<{ userId: string; email: string } | null> {
  const token = getAuthToken(request);
  if (!token) return null;

  const payload = verifyToken(token);
  if (!payload) return null;

  return { userId: payload.userId, email: payload.email };
}

export function jsonResponse(data: any, status: number = 200) {
  return NextResponse.json(data, { status });
}

export function errorResponse(message: string, status: number = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function unauthorizedResponse() {
  return errorResponse("Unauthorized", 401);
}
