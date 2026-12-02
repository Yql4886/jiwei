/**
 * 网页构建下的占位实现。
 *
 * 网页版永远走 `httpTransport`（见 src/api.ts 的 IN_APP 分支），这个实现不应被触发；
 * 它存在的唯一理由：`localTransport.ts` 里的 `import ... from '@inapp-backend'` 是静态 import，
 * Rollup 在打包时必须能解析到东西 —— 网页构建把它指向这里（而不是真实的服务端后端），
 * 于是网页产物里既不会有 PGlite wasm，也不会有任何服务端源码。
 */
export function createInAppBackend(): never {
  throw new Error(
    '当前产物是网页形态，没有 App 内数据层。要打手机包请用 VITE_INAPP=true 构建（scripts/build-apk.ps1 已代劳）。'
  );
}
