// ------------------------------------------------------------
// shared/types.ts
// Types used by BOTH the server and the browser code.
// Sharing them means the server and browser always agree on
// what the data looks like - TypeScript warns us if they don't.
// ------------------------------------------------------------

// The user info we send to the browser (never includes the password!)
export interface PublicUser {
  id: string;
  name: string;
  email: string;
  dept: string; // ← NEW
}

// What the browser sends to POST /api/signup
export interface SignupBody {
  name: string;
  email: string;
  dept: string; // ← NEW
  password: string;
}

// What the browser sends to POST /api/login
export interface LoginBody {
  email: string;
  password: string;
}

// What the browser sends to DELETE /api/account
export interface DeleteAccountBody {
  email: string;
  password: string;
}

// What the browser sends to PATCH /api/account
export interface UpdateAccountBody {
  currentEmail: string;
  currentPassword: string;
  name?: string;
  email?: string;
  dept?: string;
  newPassword?: string;
}

// Every reply from our API has a message, and sometimes a user
export interface ApiResponse {
  message: string;
  user?: PublicUser; // "?" means this field is optional
}
