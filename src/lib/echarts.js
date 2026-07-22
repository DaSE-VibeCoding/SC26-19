import { use, init, graphic, registerMap } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import {
  LineChart,
  BarChart,
  ScatterChart,
  EffectScatterChart,
  MapChart,
  SankeyChart,
  SunburstChart,
  PieChart,
  TreemapChart,
} from 'echarts/charts'
import {
  GeoComponent,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  MarkPointComponent,
  MarkLineComponent,
  TitleComponent,
  VisualMapComponent,
} from 'echarts/components'

use([
  CanvasRenderer,
  LineChart,
  BarChart,
  ScatterChart,
  EffectScatterChart,
  MapChart,
  GeoComponent,
  SankeyChart,
  SunburstChart,
  PieChart,
  TreemapChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  MarkPointComponent,
  MarkLineComponent,
  TitleComponent,
  VisualMapComponent,
])

export { init, graphic, registerMap }
