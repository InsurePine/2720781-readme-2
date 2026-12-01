export function validateEnvironment(environment: Record<string, unknown>) {
  const config = { ...environment };
  for (const name of [
    'PORT',
    'SMTP_PORT',
    'SMTP_TIMEOUT_MS',
    'RABBITMQ_PREFETCH',
    'RABBITMQ_TIMEOUT_MS',
  ]) {
    const value = Number(config[name]);
    if (!Number.isInteger(value) || value < 1) {
      throw new Error(`Некорректная переменная ${name}`);
    }
    config[name] = value;
  }
  if (!['true', 'false'].includes(String(config['SMTP_SECURE']))) {
    throw new Error('SMTP_SECURE должен быть true или false');
  }
  config['SMTP_SECURE'] = config['SMTP_SECURE'] === 'true';
  return config;
}
