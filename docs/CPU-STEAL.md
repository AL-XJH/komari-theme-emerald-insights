# CPU Steal 与 AL-XJH 定制本体联动

## 数据来源

本分支直接使用 AL-XJH 定制的 Komari 本体与 Agent。Agent 从 Linux `/proc/stat` 的累计计数器计算 Steal 差分百分比，本体保存实时 `cpu_steal` 和历史指标 `cpu.steal`。主题沿用原有 CPU 和负载图表，不执行节点命令。

安装定制本体、Agent 和本主题即可使用。当前接入无需 CPU Steal Monitor 插件，也无需为采集 Steal 开启远程命令权限。缺少 Steal 字段的旧 Agent 保持 CPU 和负载显示，Steal 显示无数据。

## 数据与时间轴

| 图表 | 数据与对齐方式 |
| --- | --- |
| 实时 | 从 `common:getNodeRecentStatus` 读取 `cpu_steal`，在原有观测时间点显示 |
| 历史 | 调用 `public:queryMetrics`，使用 `metric_keys=["cpu.steal"]`、节点 `entity_id`、明确的 `start` 和 `end`、`aggregation=avg`、`fill_empty=false` |
| 历史时间桶 | 后端 `time` 是桶起点，`interval_seconds` 是桶长度。按与原生负载时间桶的重叠时长加权，覆盖率低于 50% 保持缺口 |

历史视图最短为 1 小时，使用本体的聚合数据。主题不会用前后两次返回时间推测桶长度，也不会跨越离线间隔填值。缺失、非有限值和范围外值保持无数据，有效的 `0%` 正常显示。缺少有效聚合间隔的响应无法确定观测范围，历史曲线保持无数据。实时数据只映射到该条记录的时间点，中间缺失的观测继续留空。Agent 首次预热、采样失败、计数器重置或基线过期时省略 Steal，本体近期接口以 `null` 表示该次不可用。

CPU 与 Steal 共用百分比左轴，负载使用独立右轴。Steal 的绘制倍率可选 ×1、×5、×10、×20、×50，默认 ×10，绘图值在 100% 封顶。提示框始终显示真实百分比。实时提示为“Steal（真实值）”，历史提示为“Steal（真实值，区间均值）”，实际采集和聚合周期由 Agent 与本体决定。

Steal 默认隐藏，图例仍可切换。手动选择在轮询和历史视图切换时保留。关闭功能开关会隐藏图例并停止 Steal 历史请求，CPU 与负载继续显示。

## 故障排查

1. 核对本体和节点是否使用支持 Steal 的定制版本。检查最近状态中的 `cpu_steal` 是否为 `0..100` 的数字。
2. 历史无数据时检查 `public:queryMetrics` 返回的 `cpu.steal`、节点 ID、时间范围和 `interval_seconds`。新节点需要先积累上报数据。
3. 对于接口错误、无权限或节点离线，保留原生 CPU 和负载图。Steal 无数据时不应出现 `NaN%`。
4. 展示倍率只影响曲线高度，验证数值应读取提示框中的真实百分比。

## 回归检查

- `tests/cpu-steal/api.test.ts` 覆盖明确查询范围、零值、无效值、桶长度、边界裁剪及离线缺口。
- `tests/cpu-steal/alignment.test.ts` 覆盖起点对齐、时间加权和覆盖率。
- `tests/cpu-steal/realtime.test.ts` 覆盖空值、未上报、真实零值和时间点边界。
- 浏览器回归覆盖原生 CPU 与负载、图例切换、真实百分比及历史缺口。
- 修改行为后运行 `bun run verify` 和 `bun run test:browser`，核验可安装主题 ZIP。
