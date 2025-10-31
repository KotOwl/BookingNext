import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticateRequest } from "@/lib/api-helpers";
import {
  jsonResponse,
  errorResponse,
  unauthorizedResponse,
} from "@/lib/api-helpers";

// POST /api/rooms/[id]/users - Add user to room with role
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await authenticateRequest(request);
    if (!auth) {
      return unauthorizedResponse();
    }

    const { id: roomId } = await params;
    const body = await request.json();
    const { email, role } = body;

    if (!email || !role || !["ADMIN", "USER"].includes(role)) {
      return errorResponse("Email and valid role (ADMIN or USER) are required");
    }

    // Check if current user is admin of this room
    const currentUserRoom = await prisma.roomUser.findUnique({
      where: {
        roomId_userId: {
          roomId,
          userId: auth.userId,
        },
      },
    });

    if (!currentUserRoom || currentUserRoom.role !== "ADMIN") {
      return errorResponse("Only admins can add users to rooms", 403);
    }

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return errorResponse("User not found", 404);
    }

    // Check if user is already in the room
    const existingRoomUser = await prisma.roomUser.findUnique({
      where: {
        roomId_userId: {
          roomId,
          userId: user.id,
        },
      },
    });

    if (existingRoomUser) {
      // Update role if already exists
      const updatedRoomUser = await prisma.roomUser.update({
        where: {
          roomId_userId: {
            roomId,
            userId: user.id,
          },
        },
        data: { role: role as "ADMIN" | "USER" },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });

      return jsonResponse({ roomUser: updatedRoomUser });
    }

    // Create room user
    const roomUser = await prisma.roomUser.create({
      data: {
        roomId,
        userId: user.id,
        role: role as "ADMIN" | "USER",
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return jsonResponse({ roomUser }, 201);
  } catch (error) {
    console.error("Add user to room error:", error);
    return errorResponse("Internal server error", 500);
  }
}
