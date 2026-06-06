function pad(value: number): string {
  return value.toString().padStart(2, "0");
}

export function formatIsoDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unavailable";
  }

  return [
    date.getUTCFullYear(),
    pad(date.getUTCMonth() + 1),
    pad(date.getUTCDate()),
  ].join("-");
}

export function formatIsoDateTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unavailable";
  }

  return `${formatIsoDate(value)} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())} UTC`;
}
