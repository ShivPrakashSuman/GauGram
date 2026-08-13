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
