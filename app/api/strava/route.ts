import { NextResponse } from "next/server";

async function getAccessToken(): Promise<string> {
  const response = await fetch("https://www.strava.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: process.env.STRAVA_CLIENT_ID,
      client_secret: process.env.STRAVA_CLIENT_SECRET,
      refresh_token: process.env.STRAVA_REFRESH_TOKEN,
      grant_type: "refresh_token",
    }),
  });
  const data = await response.json();
  return data.access_token;
}

export async function GET() {
  try {
    const accessToken = await getAccessToken();
    const athleteId = 1260982002; // Handled securely from your previous response

    // Fetch activities and stats in parallel to save time
    const [activitiesRes, statsRes] = await Promise.all([
      fetch(`https://www.strava.com/api/v3/athlete/activities?per_page=5`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        next: { revalidate: 900 },
      }),
      fetch(`https://www.strava.com/api/v3/athletes/${athleteId}/stats`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        next: { revalidate: 3600 }, // Stats don't need to refresh as fast (1 hour cache)
      }),
    ]);

    const activities = await activitiesRes.json();
    const stats = await statsRes.json();

    return NextResponse.json({
      activities,
      ytdRunDistance: stats.ytd_run_totals?.distance ?? 0,
      ytdRideDistance: stats.ytd_ride_totals?.distance ?? 0,
    });
  } catch (error) {
    return NextResponse.json(
      { activities: [], ytdRunDistance: 0, ytdRideDistance: 0 },
      { status: 500 },
    );
  }
}
