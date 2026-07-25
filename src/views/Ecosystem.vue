<template>
  <div class="ecosystem">
    <PageHeader title="Ecosystem Analytics" subtitle="Pipeline, library, and downloads composition" />

    <!-- Sankey: Pipeline -> Library Flow -->
    <AsyncState :loading="sankeyState.loading.value" :error="sankeyState.error.value" :height="520" @retry="loadSankey">
      <SankeyChart
        title="Pipeline Tag → Library Flow"
        subtitle="How model tasks map to development libraries"
        :data="sankeyState.data.value || { nodes: [], links: [] }"
        :height="520"
      />
    </AsyncState>

    <div class="grid grid-2 gap-20" style="margin-top:24px">
      <!-- Sunburst: Ecosystem Composition -->
      <AsyncState :loading="sunburstState.loading.value" :error="sunburstState.error.value" :height="500" @retry="loadSunburst">
        <SunburstChart
          title="Model Taxonomy"
          subtitle="Pipeline tags and their library distribution"
          :data="sunburstState.data.value || []"
          :height="500"
        />
      </AsyncState>

      <!-- Waterfall: Monthly Downloads Delta -->
      <AsyncState :loading="waterfallState.loading.value" :error="waterfallState.error.value" :height="420" @retry="loadWaterfall">
        <WaterfallChart
          title="Monthly Downloads Delta"
          subtitle="Change in downloads by pipeline category"
          :data="waterfallState.data.value || []"
          :height="420"
        />
      </AsyncState>
    </div>
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import PageHeader from '../components/PageHeader.vue'
import SankeyChart from '../components/SankeyChart.vue'
import SunburstChart from '../components/SunburstChart.vue'
import WaterfallChart from '../components/WaterfallChart.vue'
import AsyncState from '../components/AsyncState.vue'
import { getEcosystemSankey, getEcosystemSunburst, getEcosystemWaterfall } from '../api/stats'
import { useAsyncData } from '../composables/useAsyncData'

const sankeyState = useAsyncData(getEcosystemSankey, { default: { nodes: [], links: [] } })
const sunburstState = useAsyncData(getEcosystemSunburst, { default: [] })
const waterfallState = useAsyncData(getEcosystemWaterfall, { default: [] })

function loadSankey() { sankeyState.execute() }
function loadSunburst() { sunburstState.execute() }
function loadWaterfall() { waterfallState.execute() }

onMounted(() => {
  loadSankey()
  loadSunburst()
  loadWaterfall()
})
</script>

<style scoped>
.ecosystem { max-width: 1400px; }
</style>
