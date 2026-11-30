const INTEGER_SETTINGS = ['PORT', 'HTTP_TIMEOUT_MS', 'NOTIFY_HTTP_TIMEOUT_MS'];

export function validateEnvironment(environment: Record<string, unknown>) {
  const settings = { ...environment };
  for (const name of INTEGER_SETTINGS) {
    const value = Number(settings[name]);
    if (!Number.isInteger(value) || value < 1) {
      throw new Error(`Некорректная переменная ${name}`);
    }
    settings[name] = value;
  }
  return settings;
}
