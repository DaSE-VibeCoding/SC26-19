import { http } from './http'

// overview
export const getOverviewSummary = () => http.get('/overview/summary/')
export const getOverviewTrend = (params) => http.get('/overview/trend/', { params })
export const getOverviewInteractionRankings = () => http.get('/overview/interaction-rankings/')

// models
export const getModelsSummary = (params) => http.get('/models/summary/', { params })
export const getModelsTrend = (params) => http.get('/models/trend/', { params })
export const getModelsRank = (params) => http.get('/models/rank/', { params })
export const getModelsIncrementalRank = (params) => http.get('/models/rank/incremental/', { params })
export const getModelRank = (params) => http.get('/modelrank/', { params })
export const getModelRankMonths = () => http.get('/modelrank/months/')
export const getModelsDistribution = (params) => http.get('/models/distribution/', { params })
export const getModelsIncrementalDistribution = (params) => http.get('/models/distribution/incremental/', { params })
export const getModelsIncrementalTrend = (params) => http.get('/models/distribution/incremental/trend/', { params })
export const getModelsOpennessGeo = () => http.get('/models/openness-geo/')

// datasets
export const getDatasetsSummary = (params) => http.get('/datasets/summary/', { params })
export const getDatasetsTrend = (params) => http.get('/datasets/trend/', { params })
export const getDatasetsRank = (params) => http.get('/datasets/rank/', { params })
export const getDatasetsIncrementalRank = (params) => http.get('/datasets/rank/incremental/', { params })
export const getDatasetsDistribution = (params) => http.get('/datasets/distribution/', { params })
export const getDatasetsIncrementalDistribution = (params) => http.get('/datasets/distribution/incremental/', { params })
export const getDatasetsIncrementalTrend = (params) => http.get('/datasets/distribution/incremental/trend/', { params })

// spaces
export const getSpacesSummary = (params) => http.get('/spaces/summary/', { params })
export const getSpacesTrend = (params) => http.get('/spaces/trend/', { params })
export const getSpacesRank = (params) => http.get('/spaces/rank/', { params })
export const getSpacesIncrementalRank = (params) => http.get('/spaces/rank/incremental/', { params })
export const getSpacesDistribution = (params) => http.get('/spaces/distribution/', { params })
export const getSpacesIncrementalDistribution = (params) => http.get('/spaces/distribution/incremental/', { params })
export const getSpacesIncrementalTrend = (params) => http.get('/spaces/distribution/incremental/trend/', { params })

// papers
export const getPapersSummary = () => http.get('/papers/summary/')
export const getPapersTrend = (params) => http.get('/papers/trend/', { params })
export const getPapersRank = (params) => http.get('/papers/rank/', { params })
export const getPapersIncrementalRank = (params) => http.get('/papers/rank/incremental/', { params })

// posts
export const getPostsSummary = () => http.get('/posts/summary/')
export const getPostsTrend = (params) => http.get('/posts/trend/', { params })
export const getPostsRank = (params) => http.get('/posts/rank/', { params })

// users
export const getUsersSummary = () => http.get('/users/summary/')
export const getUsersTrend = (params) => http.get('/users/trend/', { params })
export const getUsersRank = (params) => http.get('/users/rank/', { params })

// repo detail
export const getRepoDetail = (type, owner, name) =>
  http.get(`/repo/${type}/${owner}/${name}/detail/`)
export const getRepoMetrics = (type, owner, name, params) =>
  http.get(`/repo/${type}/${owner}/${name}/metrics/`, { params })
export const getRelatedRepos = (type, owner, name, params) =>
  http.get(`/repo/${type}/${owner}/${name}/related/`, { params })
export const getRepoModelRankTrend = (type, owner, name) =>
  http.get(`/repo/${type}/${owner}/${name}/modelrank-trend/`)

// cache management
export const postCacheRefresh = () => http.post('/cache/refresh/')
export const getCacheStatus = () => http.get('/cache/status/')

// search
export const searchRepos = (q) => http.get('/search/', { params: { q } })

// openness
export const getOpennessSummary = (params) => http.get('/openness/summary/', { params })
export const getOpennessQuadrant = () => http.get('/openness/quadrant/')
export const getOpennessRank = (params) => http.get('/openness/rank/', { params })
export const getOpennessOverview = () => http.get('/openness/overview/')
export const getOpennessRegion = () => http.get('/openness/region/')
export const getOpennessChina = () => http.get('/openness/china/')
export const getOpennessOrgType = () => http.get('/openness/orgtype/')
export const getOpennessL5Rank = (params) => http.get('/openness/l5rank/', { params })
export const getOpennessMatrix = (params) => http.get('/openness/matrix/', { params })
export const getOpennessQuadrantAnalysis = (params) => http.get('/openness/quadrant-analysis/', { params })
export const getOpennessGrid = (params) => http.get('/openness/grid/', { params })

// ecosystem
export const getEcosystemSankey = () => http.get('/ecosystem/sankey/')
export const getEcosystemSunburst = () => http.get('/ecosystem/sunburst/')
export const getEcosystemWaterfall = () => http.get('/ecosystem/waterfall/')
