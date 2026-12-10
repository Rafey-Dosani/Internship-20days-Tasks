export function logSafeError(event, error) {
  const details = {
    name:
      typeof error?.name === "string" && /^[A-Za-z0-9 _-]{1,80}$/.test(error.name)
        ? error.name
        : "Error",
  };

  if (typeof error?.code === "string" && /^[A-Za-z0-9_-]{1,32}$/.test(error.code)) {
    details.code = error.code;
  }

  console.error(event, details);
}
