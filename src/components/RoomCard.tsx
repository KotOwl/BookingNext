"use client";

import Link from "next/link";

interface RoomCardProps {
  room: {
    id: string;
    name: string;
    description: string;
    creator: {
      name: string;
      email: string;
    };
    roomUsers: Array<{
      role: string;
      user: {
        name: string;
        email: string;
      };
    }>;
  };
  userRole?: "ADMIN" | "USER";
}

export default function RoomCard({ room, userRole }: RoomCardProps) {
  const adminCount = room.roomUsers.filter((ru) => ru.role === "ADMIN").length;
  const userCount = room.roomUsers.filter((ru) => ru.role === "USER").length;

  return (
    <Link href={`/rooms/${room.id}`}>
      <div className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow cursor-pointer border border-gray-200">
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          {room.name}
        </h3>
        <p className="text-gray-600 mb-4 line-clamp-2">{room.description}</p>
        <div className="flex items-center justify-between text-sm text-gray-500">
          <span>Created by: {room.creator.name}</span>
          <div className="flex gap-4">
            {userRole && (
              <span
                className={`px-2 py-1 rounded text-xs font-medium ${
                  userRole === "ADMIN"
                    ? "bg-blue-100 text-blue-800"
                    : "bg-gray-100 text-gray-800"
                }`}
              >
                {userRole}
              </span>
            )}
            <span>
              {adminCount} admin{adminCount !== 1 ? "s" : ""}, {userCount} user
              {userCount !== 1 ? "s" : ""}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
