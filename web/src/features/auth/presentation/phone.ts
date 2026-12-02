/** Mongolian mobile numbers: "+976" and eight digits (phone_number.dart). */
export const MnPhone = {
  prefix: "+976",
  digits: 8,
  /** Null when `national` is a complete number, otherwise the inline error. */
  validate: (national: string): string | null => (/^\d{8}$/.test(national) ? null : "8 оронтой утасны дугаараа оруулна уу."),
  e164: (national: string) => `+976${national}`,
  /** "88001234" → "8800 1234" while typing. */
  format: (national: string) => (national.length > 4 ? `${national.slice(0, 4)} ${national.slice(4)}` : national),
  /** "+97688001234" → "+976 8800 1234". */
  display(e164: string) {
    const national = e164.startsWith("+976") ? e164.slice(4) : e164;
    return national.length === 8 ? `+976 ${national.slice(0, 4)} ${national.slice(4)}` : e164;
  },
};
