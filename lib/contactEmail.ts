/** A CRM address represents one recipient, never a list or a mailto query. */
export function contactEmailHref(email: string): string | undefined {
  const parts = email.split("@");
  if (parts.length !== 2 || !parts[0] || !parts[1] || /[\s,;<>]/u.test(email)) return undefined;
  if (Array.from(email).some(char => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127)) return undefined;
  return `mailto:${encodeURIComponent(parts[0])}@${encodeURIComponent(parts[1])}`;
}
