export const getDisplayName = (
  firstName?: string | null,
  lastName?: string | null,
  fallback = 'Unknown user'
): string => {
  const name = [firstName?.trim(), lastName?.trim()].filter(Boolean).join(' ');
  return name || fallback;
};
