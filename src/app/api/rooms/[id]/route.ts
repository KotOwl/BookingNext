import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticateRequest } from "@/lib/api-helpers";
import {
  jsonResponse,
  errorResponse,
  unauthorizedResponse,
} from "@/lib/api-helpers";

// GET /api/rooms/[id] - Get room by ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await authenticateRequest(request);
    if (!auth) {
      return unauthorizedResponse();
    }

    const { id } = await params;
    const room = await prisma.room.findUnique({
      where: { id },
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
        bookings: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
          orderBy: {
            startTime: "asc",
          },
        },
      },
    });

    if (!room) {
      return errorResponse("Room not found", 404);
    }

    return jsonResponse({ room });
  } catch (error) {
    console.error("Get room error:", error);
    return errorResponse("Internal server error", 500);
  }
}

// PATCH /api/rooms/[id] - Update room
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await authenticateRequest(request);
    if (!auth) {
      return unauthorizedResponse();
    }

    const { id } = await params;
    const body = await request.json();
    const { name, description } = body;

    // Check if user is admin of this room
    const roomUser = await prisma.roomUser.findUnique({
      where: {
        roomId_userId: {
          roomId: id,
          userId: auth.userId,
        },
      },
    });

    if (!roomUser || roomUser.role !== "ADMIN") {
      return errorResponse("Only admins can edit rooms", 403);
    }

    const room = await prisma.room.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(description && { description }),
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

    return jsonResponse({ room });
  } catch (error) {
    console.error("Update room error:", error);
    return errorResponse("Internal server error", 500);
  }
}

// DELETE /api/rooms/[id] - Delete room
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await authenticateRequest(request);
    if (!auth) {
      return unauthorizedResponse();
    }

    const { id } = await params;

    // Check if user is admin of this room
    const roomUser = await prisma.roomUser.findUnique({
      where: {
        roomId_userId: {
          roomId: id,
          userId: auth.userId,
        },
      },
    });

    if (!roomUser || roomUser.role !== "ADMIN") {
      return errorResponse("Only admins can delete rooms", 403);
    }

    await prisma.room.delete({
      where: { id },
    });

    return jsonResponse({ message: "Room deleted successfully" });
  } catch (error) {
    console.error("Delete room error:", error);
    return errorResponse("Internal server error", 500);
  }
}
