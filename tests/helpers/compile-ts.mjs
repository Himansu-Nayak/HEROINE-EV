import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import Module from 'node:module';
import os from 'node:os';
import path from 'node:path';

/**
 * Compiles TypeScript entry files (and everything they import locally) into
 * outDir, preserving the `src/` relative layout and supporting `@/` aliases.
 */
export function compileTypeScript(files, outDir, options = {}) {
  const configDir = fs.mkdtempSync(path.join(os.tmpdir(), 'heroine-tsconfig-'));
  const repoRoot = process.cwd().replaceAll('\\', '/');
  const configPath = path.join(configDir, 'tsconfig.json');
  const config = {
    compilerOptions: {
      target: 'es2022',
      module: 'commonjs',
      moduleResolution: 'node',
      esModuleInterop: true,
      skipLibCheck: true,
      noCheck: options.noCheck !== false,
      rootDir: `${repoRoot}/src`,
      outDir: path.resolve(outDir).replaceAll('\\', '/'),
      baseUrl: repoRoot,
      paths: { '@/*': ['src/*'] },
    },
    files: files.map((file) => path.resolve(file).replaceAll('\\', '/')),
  };
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
  try {
    execFileSync(
      process.execPath,
      [path.resolve(process.cwd(), 'node_modules/typescript/bin/tsc'), '-p', configPath],
      { stdio: 'pipe' }
    );
  } finally {
    fs.rmSync(configDir, { recursive: true, force: true });
  }
}

/** Maps runtime `@/...` requires to the compiled output directory. */
export function installCompiledAliasResolver(outDir) {
  const original = Module._resolveFilename;
  Module._resolveFilename = function resolveCompiledAlias(request, parent, isMain, options) {
    if (typeof request === 'string' && request.startsWith('@/')) {
      const mapped = path.join(outDir, request.slice(2));
      return original.call(this, mapped, parent, isMain, options);
    }
    return original.call(this, request, parent, isMain, options);
  };
  return () => {
    Module._resolveFilename = original;
  };
}
