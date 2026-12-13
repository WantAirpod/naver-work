import { createServer } from "http";
import { getApp, log } from "./app";
import { serveStatic } from "./static";

(async () => {
  const app = await getApp();
  const httpServer = createServer(app);

  // 정적 파일(vite 개발 서버 포함)은 API 라우트 뒤에 붙인다.
  if (process.env.NODE_ENV === "production") {
    serveStatic(app);
  } else {
    const { setupVite } = await import("./vite");
    await setupVite(httpServer, app);
  }

  // Vercel(서버리스)에서는 플랫폼이 요청을 넘겨주므로 listen하지 않는다.
  if (process.env.VERCEL) {
    log("running on Vercel serverless, skipping listen()");
    return;
  }

  const port = parseInt(process.env.PORT || "5000", 10);
  httpServer.listen(
    {
      port,
      host: "0.0.0.0",
    },
    () => {
      log(`serving on port ${port}`);
    },
  );
})();
