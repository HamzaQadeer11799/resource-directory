import { z } from "zod";

const censusSchema = z.object({
  result: z.object({
    addressMatches: z.array(
      z.object({
        coordinates: z.object({ x: z.number(), y: z.number() }),
      }),
    ),
  }),
});

// US Census geocoder: free, no API key, US addresses only
export async function geocode(address: string) {
  const url = new URL("https://geocoding.geo.census.gov/geocoder/locations/onelineaddress");
  url.searchParams.set("address", address);
  url.searchParams.set("benchmark", "Public_AR_Current");
  url.searchParams.set("format", "json");

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000), cache: "no-store" });
    if (!res.ok) {
      return null;
    }

    const parsed = censusSchema.safeParse(await res.json());
    if (!parsed.success || parsed.data.result.addressMatches.length === 0) {
      return null;
    }

    // census returns x = longitude, y = latitude
    const { x, y } = parsed.data.result.addressMatches[0].coordinates;
    return { latitude: y, longitude: x };
  } catch (err) {
    console.error(err);
    return null;
  }
}
