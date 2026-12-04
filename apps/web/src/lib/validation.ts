export interface SafeParseSchema<T> {
  safeParse(input: unknown):
    | { success: true; data: T }
    | {
        success: false;
        error: {
          issues: Array<{ path: ReadonlyArray<PropertyKey>; message: string }>;
        };
      };
}

/**
 * Memvalidasi payload form frontend menggunakan skema Zod dari @mystiepi/shared
 * sebelum dikirim ke API agar kontrak & pesan error konsisten dengan backend.
 */
export function validateWithSchema<T>(
  schema: SafeParseSchema<T>,
  payload: unknown
): { ok: true; data: T } | { ok: false; message: string } {
  const result = schema.safeParse(payload);
  if (result.success) {
    return { ok: true, data: result.data };
  }

  const first = result.error.issues[0];
  if (!first) {
    return { ok: false, message: 'Data formulir belum valid.' };
  }
  const field = first.path.length > 0 ? `${String(first.path[0])}: ` : '';
  return { ok: false, message: `${field}${first.message}` };
}
