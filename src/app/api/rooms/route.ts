import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticateRequest } from "@/lib/api-helpers";
import {
  jsonResponse,
  errorResponse,
  unauthorizedResponse,
} from "@/lib/api-helpers";

// GET /api/rooms - Get all rooms
export async function GET(request: NextRequest) {
  try {
    const auth = await authenticateRequest(request);
    if (!auth) {
      return unauthorizedResponse();
    }

    const rooms = await prisma.room.findMany({
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        roomUsers: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return jsonResponse({ rooms });
  } catch (error) {
    console.error("Get rooms error:", error);
    return errorResponse("Internal server error", 500);
  }
}

// POST /api/rooms - Create a new room
export async function POST(request: NextRequest) {
  try {
    const auth = await authenticateRequest(request);
    if (!auth) {
      return unauthorizedResponse();
    }

    const body = await request.json();
    const { name, description } = body;

    if (!name || !description) {
      return errorResponse("Name and description are required");
    }

    const room = await prisma.room.create({
      data: {
        name,
        description,
        createdBy: auth.userId,
        roomUsers: {
          create: {
            userId: auth.userId,
            role: "ADMIN",
          },
        },
      },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        roomUsers: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    });

    return jsonResponse({ room }, 201);
  } catch (error) {
    console.error("Create room error:", error);
    return errorResponse("Internal server error", 500);
  }
}
