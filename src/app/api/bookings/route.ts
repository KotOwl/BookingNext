import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticateRequest } from "@/lib/api-helpers";
import {
  jsonResponse,
  errorResponse,
  unauthorizedResponse,
} from "@/lib/api-helpers";

// GET /api/bookings - Get all bookings
export async function GET(request: NextRequest) {
  try {
    const auth = await authenticateRequest(request);
    if (!auth) {
      return unauthorizedResponse();
    }

    const { searchParams } = new URL(request.url);
    const roomId = searchParams.get("roomId");

    const where = roomId ? { roomId } : {};

    const bookings = await prisma.booking.findMany({
      where,
      include: {
        room: {
          select: {
            id: true,
            name: true,
            description: true,
          },
        },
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
    });

    return jsonResponse({ bookings });
  } catch (error) {
    console.error("Get bookings error:", error);
    return errorResponse("Internal server error", 500);
  }
}

// POST /api/bookings - Create a new booking
export async function POST(request: NextRequest) {
  try {
    const auth = await authenticateRequest(request);
    if (!auth) {
      return unauthorizedResponse();
    }

    const body = await request.json();
    const { roomId, startTime, endTime, description } = body;

    if (!roomId || !startTime || !endTime) {
      return errorResponse("Room ID, start time, and end time are required");
    }

    const start = new Date(startTime);
    const end = new Date(endTime);

    if (start >= end) {
      return errorResponse("End time must be after start time");
    }

    if (start < new Date()) {
      return errorResponse("Cannot book in the past");
    }

    // Check if user has access to this room (admin or user)
    const roomUser = await prisma.roomUser.findUnique({
      where: {
        roomId_userId: {
          roomId,
          userId: auth.userId,
        },
      },
    });

    // Check if user is admin of the room (only admins can create bookings)
    if (!roomUser || roomUser.role !== "ADMIN") {
      return errorResponse("Only admins can create bookings", 403);
    }

    // Check for time conflicts
    const conflictingBooking = await prisma.booking.findFirst({
      where: {
        roomId,
        OR: [
          {
            AND: [{ startTime: { lte: start } }, { endTime: { gt: start } }],
          },
          {
            AND: [{ startTime: { lt: end } }, { endTime: { gte: end } }],
          },
          {
            AND: [{ startTime: { gte: start } }, { endTime: { lte: end } }],
          },
        ],
      },
    });

    if (conflictingBooking) {
      return errorResponse("Room is already booked for this time slot", 409);
    }

    const booking = await prisma.booking.create({
      data: {
        roomId,
        userId: auth.userId,
        startTime: start,
        endTime: end,
        description: description || null,
      },
      include: {
        room: {
          select: {
            id: true,
            name: true,
            description: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return jsonResponse({ booking }, 201);
  } catch (error) {
    console.error("Create booking error:", error);
    return errorResponse("Internal server error", 500);
  }
}
