# Pink Christmas · 粉色心动圣诞

基于原 noel-particle-tree 项目升级的可分享 3D 圣诞贺卡。保留原有三套 Three.js 粒子动画、照片挂饰、祝福编辑、音乐和 HTML 导出，并增加浏览器摄像头手势交互。

## 手势交互
- **张开手掌**：粒子向外散开。
- **握拳**：粒子重新聚合。
- **拇指与食指捏合**：连续缩放。
- **左右移动手掌**：旋转圣诞树。
- **持续捏合约 0.85 秒**：触发粉色爱心特效（比心）。
- **剪刀手**：显示手势状态，可继续扩展为照片/祝福动作。

手势通过 MediaPipe Tasks Vision Hand Landmarker 在浏览器本地识别，摄像头视频不上传服务器。首次启用需要联网加载 WASM 与模型文件。

## 运行
摄像头 API 需要安全上下文：使用 GitHub Pages 等 HTTPS 网站，或 localhost。直接通过 file:// 打开时，浏览器通常会阻止摄像头访问。

```bash
python -m http.server 8000
```

然后访问 http://localhost:8000。在页面点击「开启手势互动」，允许摄像头权限。

## 分享与部署
将项目发布到 GitHub Pages（Settings → Pages → Deploy from a branch → main / root）。发布后用 HTTPS 链接分享。朋友可不启用摄像头直接观看；启用手势时需允许摄像头并保持网络连接。

## 第三方依赖与许可
- Three.js：见 vendor/LICENSE-three.txt。
- 原粒子树采样及上游项目说明：见 LICENSE-interactive-xmas-tree.txt。
- MediaPipe Tasks Vision：通过 jsDelivr CDN 加载，Google MediaPipe 项目采用 Apache-2.0 许可，未将其源码复制进本仓库。
- MediaPipe 手部模型通过 Google-hosted model URL 加载。

## 说明
本次新增手势模块为项目集成代码；识别结果会受光线、摄像头角度、手部遮挡及浏览器性能影响。手机浏览器需在 HTTPS 环境下测试。