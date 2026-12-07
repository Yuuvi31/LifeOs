import { NextResponse } from "next/server";

export async function GET() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    return NextResponse.json({ error: "Missing GITHUB_TOKEN on server" }, { status: 500 });
  }

  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };

  try {
    const [userRes, reposRes] = await Promise.all([
      fetch("https://api.github.com/user", { headers, next: { revalidate: 300 } }),
      fetch("https://api.github.com/user/repos?sort=pushed&per_page=8&affiliation=owner", {
        headers,
        next: { revalidate: 300 },
      }),
    ]);

    if (!userRes.ok) {
      return NextResponse.json({ error: `GitHub API error: ${userRes.status}` }, { status: userRes.status });
    }

    const user = await userRes.json();
    const repos = reposRes.ok ? await reposRes.json() : [];

    const langCounts: Record<string, number> = {};
    for (const r of repos) {
      if (r.language) {
        langCounts[r.language] = (langCounts[r.language] || 0) + 1;
      }
    }

    return NextResponse.json({
      profile: {
        login: user.login,
        name: user.name,
        avatar_url: user.avatar_url,
        public_repos: user.public_repos,
        total_private_repos: user.total_private_repos ?? 0,
        followers: user.followers,
      },
      repos: repos.map((r: Record<string, unknown>) => ({
        id: r.id,
        name: r.name,
        html_url: r.html_url,
        private: r.private,
        language: r.language,
        stargazers_count: r.stargazers_count,
        pushed_at: r.pushed_at,
      })),
      languages: Object.entries(langCounts).sort((a, b) => b[1] - a[1]),
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to fetch GitHub";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
