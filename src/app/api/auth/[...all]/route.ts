import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";
import {connectDB} from "@/lib/db";

const handler = toNextJsHandler(auth);

export async function GET(request: Request) {
  await connectDB();
  return handler.GET(request);
}

export async function POST(request: Request) {
  await connectDB();
  return handler.POST(request);
}
