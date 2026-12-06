// Pure conversion from a RideWithGPS route JSON document (the response of
// GET https://ridewithgps.com/routes/<id>.json, optionally with a privacy_code
// query parameter) into the route-point shape the app loads GPX routes as:
// { lat, lng, ele }. No DOM, no fetch, no app state — byte/JSON in, points out,
// so it is unit-tested like the other pure route modules.
//
// RideWithGPS track points use { x: longitude, y: latitude, e: elevation },
// i.e. the coordinate axes are named x/y but x is lng and y is lat. Elevation
// may be absent on some points; those become elevationMissing so downstream
// distance/grade logic can fall back to horizontal length (see route.mjs).

// Build the .json API URL from a user-supplied RideWithGPS route URL. The
// .json suffix is inserted at the end of the path segment, before any query or
// fragment, so a privacy_code query string survives intact:
//   …/routes/57426157?privacy_code=x  ->  …/routes/57426157.json?privacy_code=x
export function rideWithGpsJsonUrl(url) {
  const parsed = new URL(url);
  // Drop a trailing slash, then append .json to the path. An empty path (just a
  // host) stays empty rather than becoming "/.json".
  const path = parsed.pathname.replace(/\/+$/, "");
  parsed.pathname = path ? `${path}.json` : "";
  return parsed.toString();
}

// Convert a parsed RideWithGPS route document into route points
// ({ lat, lng, ele, elevationMissing? }) ordered by cumulative distance. Points
// missing an elevation get elevationMissing so enrichRoute/gradeAt treat them
// as gaps instead of interpolating a fake 0 m.
export function rideWithGpsToRoutePoints(doc) {
  const trackPoints = Array.isArray(doc?.track_points) ? doc.track_points : [];
  return trackPoints
    .map((point) => {
      const lng = Number(point?.x);
      const lat = Number(point?.y);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
      // A null/undefined/non-finite elevation means "no data", not sea level —
      // Number(null) is 0, so check the raw value before coercing.
      const rawEle = point?.e;
      const ele = Number(rawEle);
      return rawEle != null && Number.isFinite(ele)
        ? { lat, lng, ele }
        : { lat, lng, ele: 0, elevationMissing: true };
    })
    .filter(Boolean);
}

// The route name shown in the top-bar GPX chip. RideWithGPS carries a curated
// name; fall back to null when absent so the caller can use its own default.
export function rideWithGpsRouteName(doc) {
  const name = typeof doc?.name === "string" ? doc.name.trim() : "";
  return name || null;
}