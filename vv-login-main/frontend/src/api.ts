export interface PublicUser {
  id: string;
  name: string;
  email: string;
  dept: string;
}

export interface ApiResponse {
  message: string;
  user?: PublicUser;
}

export interface LoginBody {
  email: string;
  password: string;
}

export interface SignupBody extends LoginBody {
  name: string;
  dept: string;
}

export interface UpdateAccountBody {
  currentEmail: string;
  currentPassword: string;
  name?: string;
  email?: string;
  dept?: string;
  newPassword?: string;
}

export interface DeleteAccountBody {
  email: string;
  password: string;
}

export class SessionExpiredError extends Error {
  constructor() {
    super("Your session has expired.");
    this.name = "SessionExpiredError";
  }
}

export async function readApiResponse(response: Response): Promise<ApiResponse> {
  return (await response.json()) as ApiResponse;
}

export async function loadSessionUser(): Promise<PublicUser> {
  const response = await fetch("/api/session");
  if (response.status === 401) {
    window.location.replace("index.html");
    throw new SessionExpiredError();
  }
  const result = await readApiResponse(response);
  if (!response.ok || !result.user) {
    throw new Error(result.message || "Unable to load your account.");
  }
  return result.user;
}
