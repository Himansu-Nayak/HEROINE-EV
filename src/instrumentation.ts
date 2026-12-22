export async function register() {
  if (process.env.NEXT_RUNTIME === 'edge') return;
  const { assertProductionEnvironment } = await import('./lib/config/runtime-env');
  const result = assertProductionEnvironment(process.env);
  for (const warning of result.warnings) {
    console.warn(`[startup] environment warning: ${warning}`);
  }
}
