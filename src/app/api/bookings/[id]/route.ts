import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { authenticateRequest } from "@/lib/api-helpers";
import {
  jsonResponse,
  errorResponse,
  unauthorizedResponse,
} from "@/lib/api-helpers";

// GET /api/bookings/[id] - Get booking by ID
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
    const booking = await prisma.booking.findUnique({
      where: { id },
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

    if (!booking) {
      return errorResponse("Booking not found", 404);
    }

    return jsonResponse({ booking });
  } catch (error) {
    console.error("Get booking error:", error);
    return errorResponse("Internal server error", 500);
  }
}

// PATCH /api/bookings/[id] - Update booking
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
    const { startTime, endTime, description } = body;

    // Get booking
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        room: true,
      },
    });

    if (!booking) {
      return errorResponse("Booking not found", 404);
    }

    // Check if user is admin of the room
    const roomUser = await prisma.roomUser.findUnique({
      where: {
        roomId_userId: {
          roomId: booking.roomId,
          userId: auth.userId,
        },
      },
    });

    if (!roomUser || roomUser.role !== "ADMIN") {
      return errorResponse("Only admins can edit bookings", 403);
    }

    const start = startTime ? new Date(startTime) : booking.startTime;
    const end = endTime ? new Date(endTime) : booking.endTime;

    if (start >= end) {
      return errorResponse("End time must be after start time");
    }

    // Check for time conflicts (excluding current booking)
    if (startTime || endTime) {
      const conflictingBooking = await prisma.booking.findFirst({
        where: {
          id: { not: id },
          roomId: booking.roomId,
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
    }

    const updatedBooking = await prisma.booking.update({
      where: { id },
      data: {
        ...(startTime && { startTime: start }),
        ...(endTime && { endTime: end }),
        ...(description !== undefined && { description }),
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

    return jsonResponse({ booking: updatedBooking });
  } catch (error) {
    console.error("Update booking error:", error);
    return errorResponse("Internal server error", 500);
  }
}

// DELETE /api/bookings/[id] - Delete booking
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

    // Get booking
    const booking = await prisma.booking.findUnique({
      where: { id },
    });

    if (!booking) {
      return errorResponse("Booking not found", 404);
    }

    // Check if user is admin of the room
    const roomUser = await prisma.roomUser.findUnique({
      where: {
        roomId_userId: {
          roomId: booking.roomId,
          userId: auth.userId,
        },
      },
    });

    if (!roomUser || roomUser.role !== "ADMIN") {
      return errorResponse("Only admins can delete bookings", 403);
    }

    await prisma.booking.delete({
      where: { id },
    });

    return jsonResponse({ message: "Booking deleted successfully" });
  } catch (error) {
    console.error("Delete booking error:", error);
    return errorResponse("Internal server error", 500);
  }
}
