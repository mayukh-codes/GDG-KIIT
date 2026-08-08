const GITHUB_API_BASE = 'https://api.github.com';

type GithubResponse = { status: number; statusText: string };

function buildHeaders(token?: string, accept = 'application/vnd.github.v3+json') {
  const headers: Record<string, string> = {
    Accept: accept,
    'User-Agent': 'DevSuite/1.0',
  };

  if (token) {
    headers.Authorization = `token ${token}`;
  }

  return headers;
}

function createError(response: GithubResponse, message: string) {
  return new Error(`${message} (${response.status} ${response.statusText})`);
}

function encodeGithubPath(filePath: string) {
  return filePath.split('/').map(encodeURIComponent).join('/');
}

export async function fetchPullRequestDiff(owner: string, repo: string, pullNumber: number): Promise<string> {
  const token = process.env.GITHUB_TOKEN;
  const url = `${GITHUB_API_BASE}/repos/${owner}/${repo}/pulls/${pullNumber}`;
  const response = await fetch(url, {
    method: 'GET',
    headers: buildHeaders(token, 'application/vnd.github.v3.diff'),
  });

  if (!response.ok) {
    throw createError(response, 'Unable to fetch pull request diff');
  }

  return response.text();
}

export async function postPullRequestComment(owner: string, repo: string, pullNumber: number, comment: string): Promise<void> {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    throw new Error('GitHub token is required to post PR comments. Set GITHUB_TOKEN in the environment.');
  }

  const url = `${GITHUB_API_BASE}/repos/${owner}/${repo}/issues/${pullNumber}/comments`;
  const response = await fetch(url, {
    method: 'POST',
    headers: buildHeaders(token),
    body: JSON.stringify({ body: comment }),
  });

  if (!response.ok) {
    throw createError(response, 'Unable to post PR comment');
  }
}

export async function fetchRepositoryInfo(owner: string, repo: string): Promise<{ defaultBranch: string; description: string | null; name: string; }> {
  const url = `${GITHUB_API_BASE}/repos/${owner}/${repo}`;
  const response = await fetch(url, {
    method: 'GET',
    headers: buildHeaders(process.env.GITHUB_TOKEN),
  });

  if (!response.ok) {
    throw createError(response, 'Unable to fetch repository info');
  }

  const json = await response.json();
  return {
    defaultBranch: json.default_branch,
    description: json.description || null,
    name: json.name,
  };
}

export async function fetchRepositoryTree(owner: string, repo: string, branch: string): Promise<Array<{ path: string; type: string }>> {
  const url = `${GITHUB_API_BASE}/repos/${owner}/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`;
  const response = await fetch(url, {
    method: 'GET',
    headers: buildHeaders(process.env.GITHUB_TOKEN),
  });

  if (!response.ok) {
    throw createError(response, 'Unable to fetch repository tree');
  }

  const json = await response.json();
  return Array.isArray(json.tree) ? json.tree.map((entry: any) => ({ path: String(entry.path), type: String(entry.type) })) : [];
}

export async function fetchRepositoryFileContent(owner: string, repo: string, filePath: string): Promise<string | null> {
  const url = `${GITHUB_API_BASE}/repos/${owner}/${repo}/contents/${encodeGithubPath(filePath)}`;
  const response = await fetch(url, {
    method: 'GET',
    headers: buildHeaders(process.env.GITHUB_TOKEN, 'application/vnd.github.v3.raw'),
  });

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw createError(response, `Unable to fetch file content for ${filePath}`);
  }

  return response.text();
}

export async function createOrUpdateRepositoryFile(owner: string, repo: string, filePath: string, content: string, message: string, branch?: string): Promise<void> {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    throw new Error('GitHub token is required to modify repository content. Set GITHUB_TOKEN in the environment.');
  }

  const defaultBranch = branch || (await fetchRepositoryInfo(owner, repo)).defaultBranch;
  const encodedPath = encodeGithubPath(filePath);
  const fileUrl = `${GITHUB_API_BASE}/repos/${owner}/${repo}/contents/${encodedPath}`;

  let sha: string | undefined;
  const headResponse = await fetch(fileUrl, {
    method: 'GET',
    headers: buildHeaders(token, 'application/vnd.github.v3+json'),
  });

  if (headResponse.ok) {
    const fileJson = await headResponse.json();
    sha = fileJson.sha;
  } else if (headResponse.status !== 404) {
    throw createError(headResponse, `Unable to inspect existing file ${filePath}`);
  }

  const putBody: Record<string, unknown> = {
    message,
    content: Buffer.from(content, 'utf8').toString('base64'),
    branch: defaultBranch,
  };

  if (sha) {
    putBody.sha = sha;
  }

  const putResponse = await fetch(fileUrl, {
    method: 'PUT',
    headers: buildHeaders(token),
    body: JSON.stringify(putBody),
  });

  if (!putResponse.ok) {
    throw createError(putResponse, `Unable to create or update file ${filePath}`);
  }
}
