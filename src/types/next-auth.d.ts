import { DefaultSession } from "next-auth";
import { User } from "./index";

declare module "next-auth" {
  interface Session {
    user: User;
    apiToken?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId?: string;
    role?: string;
    onboardingComplete?: boolean;
    dbUser?: User;
    apiToken?: string;
  }
}
