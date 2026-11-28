# Road Geometry Lab Pro

公路车几何实验室 · PRO 1.1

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
- 坐高与后移量均以实际着坐点为基准：SitY = √(SaddleHeight² − Setback²)，SitX = −Setback。新增“着坐点到夹头垂直高差”（默认 40 mm），夹头安装点沿 STA 轴线定位：ClampY = SitY − SitDrop，ClampX = −ClampY / tan(STA)。座杆外露长度按夹头点沿座杆轴线的位置估算；夹头到着坐点之间以简化导轨 / 坐垫壳体连接示意。该参数是垂直高差，不是沿座杆轴线的距离；请按实际坐垫与座杆夹头结构测量并调整。旧版项目缺少该字段时会自动补入 40 mm。
- 本工具用于几何计算与方案比较，不替代专业人体动态 Bike Fit，也不是机械安全认证。把立、前叉、碗组的兼容性及允许垫高必须遵循厂家规格。
- 默认 A/B 数据仅为通用示例，并非任何真实车型的官方数据。

- 几何模型审计记录与独立数值核验见 [GEOMETRY_AUDIT.md](./GEOMETRY_AUDIT.md)。

## 项目结构

- `index.html` — 主应用
- `manifest.webmanifest` — PWA 清单
- `sw.js` — 离线缓存 Service Worker
- `icon-180.png`, `icon-192.png`, `icon.svg` — 应用图标
