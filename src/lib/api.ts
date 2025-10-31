const API_BASE = "/api";

export interface ApiError {
  error: string;
}

export class ApiClient {
  private token: string | null = null;

  setToken(token: string | null) {
    this.token = token;
    if (typeof window !== "undefined") {
      if (token) {
        localStorage.setItem("auth_token", token);
      } else {
        localStorage.removeItem("auth_token");
      }
    }
  }

  getToken(): string | null {
    if (typeof window !== "undefined" && !this.token) {
      this.token = localStorage.getItem("auth_token");
    }
    return this.token;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Request failed");
    }

    return data as T;
  }

  // Auth
  async register(name: string, email: string, password: string) {
    return this.request<{ user: any; token: string }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });
  }

  async login(email: string, password: string) {
    return this.request<{ user: any; token: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  }

  async getMe() {
    return this.request<{ user: any }>("/auth/me");
  }

  // Rooms
  async getRooms() {
    return this.request<{ rooms: any[] }>("/rooms");
  }

  async getRoom(id: string) {
    return this.request<{ room: any }>(`/rooms/${id}`);
  }

  async createRoom(name: string, description: string) {
    return this.request<{ room: any }>("/rooms", {
      method: "POST",
      body: JSON.stringify({ name, description }),
    });
  }

  async updateRoom(id: string, name: string, description: string) {
    return this.request<{ room: any }>(`/rooms/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ name, description }),
    });
  }

  async deleteRoom(id: string) {
    return this.request<{ message: string }>(`/rooms/${id}`, {
      method: "DELETE",
    });
  }

  async addUserToRoom(roomId: string, email: string, role: "ADMIN" | "USER") {
    return this.request<{ roomUser: any }>(`/rooms/${roomId}/users`, {
      method: "POST",
      body: JSON.stringify({ email, role }),
    });
  }

  // Bookings
  async getBookings(roomId?: string) {
    const query = roomId ? `?roomId=${roomId}` : "";
    return this.request<{ bookings: any[] }>(`/bookings${query}`);
  }

  async getBooking(id: string) {
    return this.request<{ booking: any }>(`/bookings/${id}`);
  }

  async createBooking(
    roomId: string,
    startTime: string,
    endTime: string,
    description?: string
  ) {
    return this.request<{ booking: any }>("/bookings", {
      method: "POST",
      body: JSON.stringify({ roomId, startTime, endTime, description }),
    });
  }

  async updateBooking(
    id: string,
    startTime?: string,
    endTime?: string,
    description?: string
  ) {
    return this.request<{ booking: any }>(`/bookings/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ startTime, endTime, description }),
    });
  }

  async deleteBooking(id: string) {
    return this.request<{ message: string }>(`/bookings/${id}`, {
      method: "DELETE",
    });
  }
}

export const apiClient = new ApiClient();
