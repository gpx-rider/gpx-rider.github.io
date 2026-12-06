import assert from "node:assert/strict";
import test from "node:test";
import {
  rideWithGpsJsonUrl,
  rideWithGpsRouteName,
  rideWithGpsToRoutePoints,
} from "../app/route/ridewithgps.mjs";

test("rideWithGpsJsonUrl inserts .json before the query string", () => {
  assert.equal(
    rideWithGpsJsonUrl("https://ridewithgps.com/routes/57426157?privacy_code=abc"),
    "https://ridewithgps.com/routes/57426157.json?privacy_code=abc",
  );
});

test("rideWithGpsJsonUrl handles a bare route URL and a trailing slash", () => {
  assert.equal(
    rideWithGpsJsonUrl("https://ridewithgps.com/routes/57426157"),
    "https://ridewithgps.com/routes/57426157.json",
  );
  assert.equal(
    rideWithGpsJsonUrl("https://ridewithgps.com/routes/57426157/"),
    "https://ridewithgps.com/routes/57426157.json",
  );
});

test("rideWithGpsJsonUrl preserves the fragment when present", () => {
  assert.equal(
    rideWithGpsJsonUrl("https://ridewithgps.com/routes/123#top"),
    "https://ridewithgps.com/routes/123.json#top",
  );
});

test("rideWithGpsToRoutePoints maps x/y/e to lng/lat/ele in track order", () => {
  const doc = {
    track_points: [
      { x: -103.66392, y: 30.37027, e: 1355.6 },
      { x: -103.6642, y: 30.37071, e: 1355.4 },
    ],
  };
  const points = rideWithGpsToRoutePoints(doc);
  assert.equal(points.length, 2);
  assert.deepEqual(points[0], { lat: 30.37027, lng: -103.66392, ele: 1355.6 });
  assert.deepEqual(points[1], { lat: 30.37071, lng: -103.6642, ele: 1355.4 });
});

test("rideWithGpsToRoutePoints flags missing elevation as elevationMissing", () => {
  const doc = {
    track_points: [
      { x: 1, y: 2, e: 100 },
      { x: 3, y: 4 }, // no elevation
      { x: 5, y: 6, e: null }, // null elevation
    ],
  };
  const points = rideWithGpsToRoutePoints(doc);
  assert.equal(points.length, 3);
  assert.equal(points[0].elevationMissing, undefined);
  assert.equal(points[1].elevationMissing, true);
  assert.equal(points[2].elevationMissing, true);
});

test("rideWithGpsToRoutePoints drops points with non-finite coordinates", () => {
  const doc = {
    track_points: [
      { x: 1, y: 2, e: 10 },
      { x: NaN, y: 2, e: 10 },
      { x: 3, y: "abc", e: 10 },
    ],
  };
  const points = rideWithGpsToRoutePoints(doc);
  assert.equal(points.length, 1);
});

test("rideWithGpsToRoutePoints returns an empty list for a malformed document", () => {
  assert.deepEqual(rideWithGpsToRoutePoints(null), []);
  assert.deepEqual(rideWithGpsToRoutePoints({}), []);
  assert.deepEqual(rideWithGpsToRoutePoints({ track_points: "nope" }), []);
});

test("rideWithGpsRouteName trims and falls back to null", () => {
  assert.equal(rideWithGpsRouteName({ name: "  383 2026  " }), "383 2026");
  assert.equal(rideWithGpsRouteName({ name: "   " }), null);
  assert.equal(rideWithGpsRouteName({}), null);
  assert.equal(rideWithGpsRouteName(null), null);
});