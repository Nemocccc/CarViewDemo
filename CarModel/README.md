# Vibe EV X1 智能车控台

新能源汽车中控大屏风格的 3D 智能车控台 Demo。

## 启动

```bash
npm install
npm run dev
```

然后打开 Vite 输出的本地地址。

## 已实现

- React + TypeScript + Vite
- React Three Fiber / Drei 3D 展厅场景
- 可旋转、缩放和恢复默认视角
- 接入开源 `Car Scene` glTF 车模（CC BY 4.0），加载失败时自动回退原创程序化概念车
- 原创概念车的车窗升降、车门、后备箱、灯光动画
- 车窗、车门、灯光、空调和驾驶模式控制面板
- 3D 热点与右侧控制面板联动
- `useReducer + Context` 统一车辆状态和操作记录
- Web Speech API 中文语音控制
- 文字指令兜底与推荐指令
- 响应式深色车机控制台界面

## 资产说明

当前场景默认通过 jsDelivr 加载 [Swastyy/gltf-car](https://github.com/Swastyy/gltf-car) 中的 `scene.gltf`。该模型来源于 Sketchfab 的 [Car Scene](https://sketchfab.com/3d-models/car-scene-b7b32eaca80d460c9338197e2c9d1408)，作者为 toivo，采用 **CC BY 4.0**，商业使用允许但必须保留作者署名。

署名：This work is based on "Car Scene" (https://sketchfab.com/3d-models/car-scene-b7b32eaca80d460c9338197e2c9d1408) by toivo (https://sketchfab.com/toivo) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/).

模型通过 `useGLTF` 载入并自动居中、缩放、启用阴影；点击模型或热点仍会联动现有控制面板。由于该开源资源没有稳定的车控节点命名，车窗/车门/尾门动画继续由程序化 fallback 提供，后续如果换成带 `Window_FL`、`Door_FL`、`Trunk`、`Headlight_L` 节点的正式 GLB，可直接在 `VehicleScene.tsx` 增加节点动画映射。

## 支持的文字/语音指令示例

- 打开左前车窗
- 关闭所有车窗
- 打开后备箱
- 打开车灯 / 关闭车灯
- 打开双闪
- 打开空调
- 切换运动模式
- 查询电量

浏览器不支持 `SpeechRecognition` 时，直接使用助手下方的文字输入框或快捷指令。
