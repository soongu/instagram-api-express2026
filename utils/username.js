
export function isValidUsername(username) {
  return /^[^.]+(\.[^.]+)*$/.test(username);
}