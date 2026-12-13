/**
 * Vercel 빌드 (Build Output API).
 *
 * Vercel의 기본 api/ 컴파일러는 api/index.ts만 변환하고 ../server/app 같은
 * 상위 디렉터리 TS 파일을 번들하지 않아 런타임에서 ERR_MODULE_NOT_FOUND가 난다.
 * 그래서 클라이언트는 vite로, API는 esbuild로 "한 파일"로 묶어
 * .vercel/output 아래에 직접 배치한다.
 */
import { build as esbuild } from "esbuild";
import { build as viteBuild } from "vite";
import { rm, mkdir, writeFile, cp } from "node:fs/promises";

const OUT = ".vercel/output";
const FUNC = `${OUT}/functions/api.func`;

await rm(OUT, { recursive: true, force: true });

console.log("building client...");
await viteBuild();

console.log("building api function...");
await mkdir(FUNC, { recursive: true });
await cp("dist/public", `${OUT}/static`, { recursive: true });

await esbuild({
  entryPoints: ["api/index.ts"],
  bundle: true,
  platform: "node",
  target: "node22",
  format: "cjs",
  outfile: `${FUNC}/index.js`,
  // 네이티브/선택적 모듈만 외부로 둔다.
  external: ["bufferutil", "utf-8-validate", "pg-native", "canvas"],
  footer: { js: "module.exports = module.exports.default;" },
  logLevel: "info",
});

await writeFile(
  `${FUNC}/.vc-config.json`,
  JSON.stringify(
    {
      runtime: "nodejs22.x",
      handler: "index.js",
      launcherType: "Nodejs",
      shouldAddHelpers: false,
      regions: ["icn1"],
      maxDuration: 30,
      memory: 1024,
    },
    null,
    2,
  ),
);

await writeFile(`${FUNC}/package.json`, JSON.stringify({ type: "commonjs" }));

await writeFile(
  `${OUT}/config.json`,
  JSON.stringify(
    {
      version: 3,
      routes: [
        // /api/* → 서버리스 함수 (원래 경로는 req.url로 그대로 전달된다)
        { src: "/api(?:/.*)?", dest: "/api" },
        { handle: "filesystem" },
        { src: "/.*", dest: "/index.html" },
      ],
    },
    null,
    2,
  ),
);

console.log("build output ready:", OUT);
