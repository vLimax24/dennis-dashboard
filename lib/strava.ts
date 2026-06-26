// Globale Typen-Definitionen für die Strava API Antworten

interface TokenResponse {
  token_type: string;
  access_token: string;
  refresh_token: string;
  expires_at: number;
  expires_in: number;
}

export interface StravaActivity {
  id: number;
  name: string;
  distance: number; // in Metern
  moving_time: number; // in Sekunden
  elapsed_time: number; // in Sekunden
  total_elevation_gain: number; // in Metern
  type: string; // z.B. "Run", "Ride", "Walk"
  sport_type: string;
  start_date: string; // ISO-String
  start_date_local: string;
  timezone: string;
  utc_offset: number;
  average_speed: number; // in m/s
  max_speed: number; // in m/s
  has_heartrate: boolean;
  average_heartrate?: number;
  max_heartrate?: number;
  pr_count: number;
  calories?: number;
}

/**
 * Holt einen frischen Access Token mithilfe des Refresh Tokens aus den Umgebungsvariablen.
 */
async function getAccessToken(): Promise<string> {
  const clientId = process.env.STRAVA_CLIENT_ID;
  const clientSecret = process.env.STRAVA_CLIENT_SECRET;
  const refreshToken = process.env.STRAVA_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error("Missing Strava environment variables in .env.local");
  }

  const response = await fetch("https://www.strava.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });

  if (!response.ok) {
    throw new Error(`Failed to refresh Strava token: ${response.statusText}`);
  }

  const data: TokenResponse = await response.json();
  return data.access_token;
}

/**
 * Holt die neuesten Aktivitäten deines Profils.
 * @param perPage Anzahl der Aktivitäten (Standard: 10)
 */
export async function getStravaActivities(
  perPage: number = 10,
): Promise<StravaActivity[]> {
  try {
    const accessToken = await getAccessToken();

    // Next.js spezifisches Caching: Revalidiert die Daten alle 15 Minuten (900 Sekunden)
    const response = await fetch(
      `https://www.strava.com/api/v3/athlete/activities?per_page=${perPage}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        next: {
          revalidate: 900, // 15 Minuten Caching für Next.js App Router
        },
      },
    );

    if (!response.ok) {
      throw new Error(
        `Failed to fetch Strava activities: ${response.statusText}`,
      );
    }

    return await response.json();
  } catch (error) {
    console.error("Strava API Error:", error);
    return []; // Gibt ein leeres Array zurück, damit das Dashboard bei Fehlern nicht abstürzt
  }
}
