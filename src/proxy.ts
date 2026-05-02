import { NextRequest, NextResponse } from "next/server";

function getBearerToken(req: NextRequest) {
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return null;
  return auth.split(" ")[1];
}

export function proxy(req: NextRequest) {
  if (getBearerToken(req) !== process.env.SECRET) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  return NextResponse.next();
}
