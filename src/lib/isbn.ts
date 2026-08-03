export function cleanIsbn(value: string): string {
  return value.toUpperCase().replace(/[^0-9X]/g, "");
}

export function isValidIsbn10(value: string): boolean {
  const isbn = cleanIsbn(value);
  if (!/^\d{9}[\dX]$/.test(isbn)) return false;
  const sum = [...isbn].reduce((total, char, index) => total + (char === "X" ? 10 : Number(char)) * (10 - index), 0);
  return sum % 11 === 0;
}

export function isValidIsbn13(value: string): boolean {
  const isbn = cleanIsbn(value);
  if (!/^\d{13}$/.test(isbn)) return false;
  const sum = [...isbn.slice(0, 12)].reduce((total, char, index) => total + Number(char) * (index % 2 === 0 ? 1 : 3), 0);
  return (10 - (sum % 10)) % 10 === Number(isbn[12]);
}

export function validateIsbn(value: string): { valid: true; isbn: string; kind: "isbn10" | "isbn13" } | { valid: false; message: string } {
  const isbn = cleanIsbn(value);
  if (isValidIsbn10(isbn)) return { valid: true, isbn, kind: "isbn10" };
  if (isValidIsbn13(isbn)) return { valid: true, isbn, kind: "isbn13" };
  return { valid: false, message: "Enter a valid ISBN-10 or ISBN-13." };
}

export function isbn10To13(value: string): string | null {
  const isbn10 = cleanIsbn(value);
  if (!isValidIsbn10(isbn10)) return null;
  const first12 = `978${isbn10.slice(0, 9)}`;
  const sum = [...first12].reduce((total, char, index) => total + Number(char) * (index % 2 === 0 ? 1 : 3), 0);
  return `${first12}${(10 - (sum % 10)) % 10}`;
}
