# Road Geometry Lab Pro

公路车几何实验室 · PRO 1.1.1

一个纯前端、无外部依赖的公路车几何与座舱对比工具。可通过 GitHub Pages 访问，也支持安装为 PWA，并在首次成功加载后离线使用。

## 功能

- A/B 两辆公路车的车架几何参数编辑与叠加对比
- 车架、座舱、坐垫和匹配四个工作区
- Reach、Stack、头管角、座管角、后下叉、BB Drop、前叉 Rake、轮胎有效半径等参数
- 把立、垫圈、弯把、手变和下把握点的接触点计算
- 自动座舱匹配：按把横中心、手变握点或下把握点搜索把立长度、角度和垫圈组合
- 前中心、轴距、Trail、机械拖曳距和坐垫至手变距离等指标
- 本地车库（最多 100 辆）、项目 JSON 导入/导出
- CSV 报告、SVG 几何叠图和打印 / PDF
- 深色 / 浅色主题、桌面与移动端响应式布局
- PWA 安装与离线缓存

## 在线使用

正式入口：

https://roadgeolab.com/

GitHub Pages 备用入口：

https://echoism-645.github.io/road-geometry-lab/

## 开启 GitHub Pages

1. 打开仓库 **Settings → Pages**。
2. 在 **Build and deployment** 中选择 **Deploy from a branch**。
3. Branch 选择 **main**，目录选择 **/(root)**，点击 **Save**。
4. 等待 GitHub Pages 完成部署，然后访问上方网址。

## 安装与离线使用

- Android / 桌面 Chrome、Edge：打开在线地址后，使用浏览器的“安装应用”或“添加到主屏幕”。
- iPhone / iPad：使用 Safari 打开在线地址，点“分享”→“添加到主屏幕”。
- 首次在线完整打开一次，等待页面加载完成后，Service Worker 会缓存应用外壳；之后可在支持的浏览器 / 主屏幕应用中离线打开。

## 数据与隐私

- 几何计算在浏览器本地完成，不调用 AI API，不上传车辆数据，也没有第三方追踪代码。
- 车辆车库保存在当前浏览器的 localStorage 中；清理浏览器数据可能导致本地车库丢失。请定期使用“导出项目”备份 JSON。
- 项目 JSON 格式版本为 1。

## 计算边界

- 前中心水平距按 FCx = Reach + (Stack − BB Drop) / tan(HA) + ForkOffset / sin(HA) 计算；后中心水平距为 √(CS² − BB Drop²)，水平轴距为前中心水平距与后中心水平距之和。前叉偏移按垂直于转向轴的 Fork Offset 定义。
- 地面 Trail = (WheelRadius × cos(HA) − ForkOffset) / sin(HA)；Mechanical Trail = WheelRadius × cos(HA) − ForkOffset。
- 模型假设两轮有效半径相同、轮轴同高、地面水平；若厂商给出的是五通至前轴的直线前中心距离，应与应用中的水平前中心区分。
- Stack / Reach 以头管上端中心为参考；不同厂商对测量基准的定义可能存在差异。
- 坐高与后移使用坐垫上**同一个固定着坐参考点**：`SitX = −Setback`，`SitY = √(SaddleHeight² − Setback²)`。坐高是五通至该点的直线距离；不能混用沿座管轴线测得的坐高或鼻尖后移。后移正值向后、负值向前。保持直线坐高而改变后移时，垂直高度会变化；这两个输入是测量坐标，不是单独升降座杆或滑动导轨的操作模拟。
- 座杆轴线、夹头、着坐点分开建模。`ClampY = SitY − SitDrop`，同高度的座杆轴线 `AxisX = −ClampY / tan(STA)`，`ClampX = AxisX − PostSetback`。夹头垂直高差 `SitDrop` 默认 40 mm；夹头水平后飘 `PostSetback` 默认 0 mm，正值向后、负值向前，需按实物水平测量。改变座杆后飘、STA 或夹头高差不会擅自移动已输入的着坐点，而会改变夹头至着坐点的所需偏移。
- 立管长度在“车架”页输入，按五通至立管顶的轴向距离计算。座杆轴向外露 `ClampY / sin(STA) − SeatTubeLength` 是至夹头高度的投影估值，不是裸露杆身长度、总杆长或插入深度。若夹头高度不高于立管顶，会提示该示意结构无法安装；未知实际导轨尺寸时，不使用统一的 80 mm 水平偏移阈值判断安装范围。
- 图示坐垫轮廓经过着坐参考点，圆点为着坐点、方点为夹头，二者间直角虚线只表示坐标差，不是实体导轨。模型仍假设立管与座杆轴线经过五通；弯立管、偏置立管不能仅靠有效 STA 还原。
- 曲柄最低点为正下方 6 点位脚踏轴，着坐点至该点的距离按坐标计算，不是简单的坐高加曲柄长；不包含鞋、锁片和脚踝姿态。
- 自动座舱匹配仍对齐所选握点相对五通的坐标，不改坐垫；两车着坐点不一致时会单独提醒，握点匹配成功不代表坐垫至握点的相对位置相同。
- 旧项目和本地车库缺少 `SitDrop` / `postSetback` 时分别补入 40 mm / 0 mm；已有坐高、后移和着坐点坐标保持不变。
- 本工具用于几何计算与方案比较，不替代专业人体动态 Bike Fit，也不是机械安全认证。把立、前叉、碗组的兼容性及允许垫高必须遵循厂家规格。
- 默认 A/B 数据仅为通用示例，并非任何真实车型的官方数据。

- 几何模型审计记录与独立数值核验见 [GEOMETRY_AUDIT.md](./GEOMETRY_AUDIT.md)。

## 项目结构

- `index.html` — 主应用
- `manifest.webmanifest` — PWA 清单
- `sw.js` — 离线缓存 Service Worker
- `icon-180.png`, `icon-192.png`, `icon.svg` — 应用图标

## 回归验证

运行 `node --test tests/saddle-geometry.test.cjs`（仅需 Node.js，无第三方测试依赖）。覆盖着坐点坐标、座杆同轴性、正负后飘、坐高/后移联动、曲柄最低点、旧数据兼容、项目往返、无效输入、1,620 组边界组合、SVG 着坐点及匹配提示。
