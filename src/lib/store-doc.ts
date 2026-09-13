/** The site reads latitude/longitude; the StoreLocation schema stores lat/lng. */
export function toStoreDoc(body: any) {
  const doc: any = { ...body };
  if (body.latitude !== undefined) doc.lat = Number(body.latitude);
  if (body.longitude !== undefined) doc.lng = Number(body.longitude);
  if (doc.lat !== undefined) doc.lat = Number(doc.lat);
  if (doc.lng !== undefined) doc.lng = Number(doc.lng);
  delete doc.latitude;
  delete doc.longitude;
  return doc;
}

/**
 * Coordinates only have to be *present* for the schema, which let two silent
 * mistakes through: a cleared number input arrives as `Number("") === 0`, and
 * `Number.isFinite(0)` is true — so the store lands in the Atlantic.
 *
 * Note this does not catch every swapped lat/lng pair: for Kota, 75.84 is a
 * legal latitude, so only a longitude past ±180 or a latitude past ±90 trips
 * the range check. Verify the pin on the map preview.
 *
 * Returns an error message, or null when the coordinates are usable.
 * `required` is for create; an update may legitimately omit them.
 */
export function validateStoreCoords(
  doc: { lat?: unknown; lng?: unknown },
  { required = false }: { required?: boolean } = {}
): string | null {
  if (doc.lat === undefined && doc.lng === undefined) {
    return required ? 'Latitude and longitude are required' : null;
  }
  if (!Number.isFinite(doc.lat) || !Number.isFinite(doc.lng)) {
    return 'Latitude and longitude must both be numbers';
  }
  const lat = doc.lat as number;
  const lng = doc.lng as number;
  if (lat < -90 || lat > 90) return 'Latitude must be between -90 and 90';
  if (lng < -180 || lng > 180) return 'Longitude must be between -180 and 180';
  if (lat === 0 && lng === 0) {
    return 'Coordinates 0, 0 are almost certainly a blank form, not a real store';
  }
  return null;
}
