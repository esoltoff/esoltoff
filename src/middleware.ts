import { NextResponse, type NextRequest } from "next/server";

// Protect /admin with HTTP Basic Auth.
// Set ADMIN_USER / ADMIN_PASSWORD in env. Defaults to admin/admin if not set
// (you'll see a console warning so you can't ship this to prod by accident).

export function middleware(req: NextRequest) {
  const expectedUser = process.env.ADMIN_USER ?? "admin";
  const expectedPass = process.env.ADMIN_PASSWORD;

  if (!expectedPass) {
    console.warn(
      "ADMIN_PASSWORD is not set — /admin is using a placeholder password. Configure it before deploying.",
    );
  }

  const header = req.headers.get("authorization");
  if (header?.startsWith("Basic ")) {
    const decoded = atob(header.slice(6));
    const sep = decoded.indexOf(":");
    const user = decoded.slice(0, sep);
    const pass = decoded.slice(sep + 1);
    if (user === expectedUser && pass === (expectedPass ?? "admin")) {
      return NextResponse.next();
    }
  }

  return new NextResponse("Authentication required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Eggersmann Admin"' },
  });
}

export const config = {
  matcher: ["/admin/:path*"],
};
