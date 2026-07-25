export function buildRepoDetailRoute(type, repoId) {
  if (typeof type !== 'string' || typeof repoId !== 'string') return null

  const normalizedType = type.trim()
  const parts = repoId.trim().split('/')

  if (!normalizedType || parts.length !== 2 || !parts[0] || !parts[1]) return null

  return {
    name: 'RepoDetail',
    params: {
      type: normalizedType,
      owner: parts[0],
      name: parts[1],
    },
  }
}
