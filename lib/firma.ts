// TODO: Replace with proper multi-tenant lookup based on request hostname.
// Once implemented, this should read the current domain from the request headers
// (e.g. via next/headers) and return the matching Firma record from the database.
export async function getCurrentFirma(): Promise<{ id: number }> {
  return { id: 1 }
}
