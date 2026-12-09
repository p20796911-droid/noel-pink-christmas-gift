# Pink Christmas · 粉色心动圣诞

基于 noel-particle-tree 的可分享 3D 圣诞贺卡。保留 Three.js 粒子树、照片挂饰、祝福编辑、音乐和 HTML 导出，并增加 MediaPipe 浏览器手势识别。

## 手势控制（粉色礼盒模板）
- 握拳：重新聚合圣诞树。
- 张开手掌：展开辽阔星河。
- 保持张掌并移动手掌：旋转 3D 视角。
- 丢失手部时保持场景状态；相册打开时暂停手势操作。

手势识别使用 MediaPipe Tasks Vision Hand Landmarker，在浏览器本地运行。视频不会上传。识别加入多帧稳定判断、短暂丢手容错和低分辨率/限帧处理。

## 性能调整
- 手势识别限频约 18 FPS，摄像头目标分辨率 480×360。
- 手机/窄屏减少粒子数量、降低渲染像素比和 bloom 尺寸，并跳过昂贵的地面反射渲染。
- 手势星空散开与鼠标局部粒子扰动分离；银河星尘使用独立 GPU 粒子层，背景星云与星点由合成着色器绘制。
- 展开时相机适度拉远，星点分布到更大的三维空间，降低密集泛光和星点亮度。

## 礼盒与按钮
- 点击 3D 礼盒或「打开礼物」进入相册；可切换照片/视频并缩放 100%–400%。
- 制作面板最多添加 6 张照片、3 段 MP4/WebM（视频合计不超过 20 MB）；预览与 HTML 导出携带这些内容。
- 星河展开、聚合、旋转、缩放、爱心特效均可通过按钮操作，无需摄像头。
- 本地添加的媒体不会自动上传到公共 GitHub Pages。个性化分享需导出 HTML 并自行选择合适的托管方式。

## 礼盒相册和按钮
- 工作面板支持添加照片和最多 3 段 MP4 / WebM 视频（视频总计不超过 20 MB）。预览后可点击树下礼盒或打开礼物按钮查看。
- 相册支持切换照片和视频、播放视频、按钮和双指触屏缩放，最大 400%。
- 星河展开、聚合、树体缩放、爱心特效均有按钮，不需要开启摄像头。
- 本地添加的媒体不会自动上传到公共网站；可通过导出 HTML 保留个人内容。

## 本地运行
摄像头 API 需要安全上下文：使用 GitHub Pages HTTPS，或 localhost。直接通过 file:// 打开时，浏览器通常会阻止摄像头访问。

```bash
python -m http.server 8000
```

访问 http://localhost:8000，点击「开启手势互动」并允许摄像头权限。

## 在线分享
https://p20796911-droid.github.io/noel-pink-christmas-gift/

GitHub Pages 从 main 分支根目录发布。朋友可直接打开网页观看；开启手势需要联网加载 MediaPipe WASM/模型并允许摄像头。

## 第三方依赖与许可
- Three.js：见 vendor/LICENSE-three.txt。
- 原粒子树采样：见 LICENSE-interactive-xmas-tree.txt。
- MediaPipe Tasks Vision：通过 jsDelivr CDN 加载；Google MediaPipe 项目采用 Apache-2.0 许可，未将其源码复制进本仓库。
- MediaPipe 手部模型通过 Google-hosted model URL 加载。

## 测试说明
已执行 JavaScript 语法检查、HTML 资源打包和 Git 差异空白检查。实际摄像头识别效果仍需在真实手机/电脑上测试，受光线、手部遮挡、设备算力和网络影响。