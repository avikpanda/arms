import NextAuth from 'next-auth';
import { PrismaAdapter } from '@next-auth/prisma-adapter';
import CredentialsProvider from 'next-auth/providers/credentials';
import GitHubProvider from 'next-auth/providers/github';
import GoogleProvider from 'next-auth/providers/google';
import { getToken } from 'next-auth/jwt';
import { headers } from 'next/headers';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import prisma from './prisma';
import { UserRole } from '@prisma/client';

export const authOptions = {
  adapter: PrismaAdapter(prisma),
  secret: process.env.AUTH_SECRET!,
  session: { strategy: 'jwt' as const },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  providers: (() => {
    const providers: any[] = [CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      authorize: async (credentials) => {
        const parsed = z
          .object({ email: z.string().email(), password: z.string().min(8) })
          .safeParse(credentials);

        if (!parsed.success) return null;

        const user = await prisma.user.findUnique({
          where: { email: parsed.data.email },
          include: { resources: true },
        });

        if (!user || !user.passwordHash) return null;

        const isValid = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!isValid) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          image: user.avatarUrl,
        };
      },
    })];

    if (process.env.GITHUB_ID && process.env.GITHUB_SECRET) {
      providers.push(GitHubProvider({
        clientId: process.env.GITHUB_ID,
        clientSecret: process.env.GITHUB_SECRET,
      }));
    }

    if (process.env.GOOGLE_ID && process.env.GOOGLE_SECRET) {
      providers.push(GoogleProvider({
        clientId: process.env.GOOGLE_ID,
        clientSecret: process.env.GOOGLE_SECRET,
      }));
    }

    return providers;
  })(),
  callbacks: {
    async jwt({ token, user }: { token: any; user?: any }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role;
      }
      return token;
    },
    async session({ session, token }: { session: any; token: any }) {
      if (session.user) {
        (session.user as any).id = token.id;
        (session.user as any).role = token.role;
      }
      return session;
    },
  },
};

// Extend User type for session
declare module 'next-auth' {
  interface User {
    role: UserRole;
  }
  interface Session {
    user: {
      id: string;
      email: string;
      name?: string | null;
      image?: string | null;
      role: UserRole;
    };
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string;
    role: UserRole;
  }
}

// Create the NextAuth handler
const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
export { handler as signIn, handler as signOut };

// Export auth function for use in server components (NextAuth v4 compatible)
// getToken reads the session cookie via req.cookies (SessionStore), not req.headers
export async function auth() {
  const headerList = headers();
  const cookie = headerList.get('cookie');

  if (!cookie) return null;

  // Parse cookie header into an object keyed by cookie name (keep all cookies
  // so getToken can match next-auth.session-token / __Secure-next-auth.session-token).
  const cookies: Record<string, string> = {};
  cookie.split(';').forEach((part) => {
    const eqIndex = part.indexOf('=');
    if (eqIndex > 0) {
      const name = part.slice(0, eqIndex).trim();
      const value = part.slice(eqIndex + 1).trim();
      cookies[name] = value;
    }
  });

  const token = await getToken({
    req: {
      cookies,
      headers: { cookie },
    } as any,
    secret: process.env.NEXTAUTH_SECRET,
  });

  if (!token) return null;

  return {
    user: {
      id: token.id,
      email: token.email,
      name: token.name,
      image: token.picture || token.image,
      role: token.role,
    },
  };
}