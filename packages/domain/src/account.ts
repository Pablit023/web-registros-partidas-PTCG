// Las reglas de una cuenta, las mismas en el formulario y en la API.

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 20;
export const USERNAME_PATTERN = /^[A-Za-z0-9_]+$/;

export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 128;

export function isUsername(value: string): boolean {
  return (
    value.length >= USERNAME_MIN && value.length <= USERNAME_MAX && USERNAME_PATTERN.test(value)
  );
}
