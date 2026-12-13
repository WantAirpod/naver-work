import type { IncomingMessage, ServerResponse } from "http";
import { getApp } from "../server/app";

/**
 * Vercel 서버리스 함수 진입점.
 * vercel.json의 rewrite로 /api/* 요청이 모두 이 함수로 들어온다.
 */
export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const app = await getApp();
  return (app as unknown as (request: IncomingMessage, response: ServerResponse) => void)(req, res);
}
