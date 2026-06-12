# 弹幕功能开发文档

## 概述

为 OrionTV (Android TV 客户端) 添加弹幕功能，对接 MoonTVPlus 后端已有的弹幕 API。

## 架构设计

```
MoonTVPlus 后端 (已有弹幕 API)
  ├─ GET  /api/danmaku/search?keyword=     搜索动漫
  ├─ POST /api/danmaku/match               自动匹配
  ├─ GET  /api/danmaku/episodes?animeId=   获取剧集列表
  └─ GET  /api/danmaku/comment?episodeId=  获取弹幕数据 (XML→JSON)

OrionTV 新增模块
  ├─ services/danmaku.ts           弹幕 API 封装
  ├─ stores/danmakuStore.ts        弹幕状态管理 (Zustand)
  ├─ components/DanmakuOverlay.tsx  弹幕渲染层 (Animated API)
  └─ components/DanmakuSettingsModal.tsx  弹幕设置面板

修改的现有文件
  ├─ app/play.tsx                  集成 DanmakuOverlay
  └─ components/PlayerControls.tsx  添加弹幕开关按钮
```

## 弹幕数据格式

后端返回格式 (与 B 站兼容):
```typescript
interface DanmakuComment {
  p: string; // "时间,类型,字体,颜色,时间戳,弹幕池,用户Hash,弹幕ID"
  m: string; // 弹幕内容
  cid: number;
}
```

解析规则:
- `p` 字段以逗号分隔: `[time, type, fontSize, color, timestamp, pool, hash, id]`
- `type`: 1=滚动, 4=底部, 5=顶部
- `color`: 十进制 RGB 值 (如 16777215 = #FFFFFF 白色)

## 渲染方案

使用 React Native `Animated` API + 绝对定位 `Text` 组件:
- 每条弹幕是一个从屏幕右侧滚到左侧的 `Animated.Text`
- 根据播放进度 (`positionMillis`) 触发弹幕显示
- 限制同时可见弹幕数量 (默认 30 条) 以保证 TV 端性能
- 弹幕分轨道 (track) 避免重叠，每轨道间隔固定高度

## 文件清单

### 新增文件

| 文件 | 说明 | 状态 |
|------|------|------|
| `services/danmaku.ts` | 弹幕 API 封装 | ✅ 已完成 |
| `stores/danmakuStore.ts` | Zustand 状态管理 | ✅ 已完成 |
| `components/DanmakuOverlay.tsx` | 弹幕渲染组件 | ✅ 已完成 |
| `components/DanmakuSettingsModal.tsx` | 弹幕设置面板 | ✅ 已完成 |

### 修改文件

| 文件 | 改动 | 状态 |
|------|------|------|
| `app/play.tsx` | 叠加 DanmakuOverlay，传入播放进度 | ✅ 已完成 |
| `components/PlayerControls.tsx` | 添加弹幕开关按钮 | ✅ 已完成 |

## 开发进度

- [x] 需求分析与代码调研
- [x] 开发文档编写
- [x] services/danmaku.ts — 弹幕 API 封装
- [x] stores/danmakuStore.ts — 弹幕状态管理
- [x] components/DanmakuOverlay.tsx — 弹幕渲染组件
- [x] components/DanmakuSettingsModal.tsx — 弹幕设置面板
- [x] 修改 app/play.tsx — 集成弹幕
- [x] 修改 components/PlayerControls.tsx — 弹幕按钮

## 使用流程

1. 用户进入播放页面，自动用视频标题搜索弹幕源
2. 匹配成功后加载弹幕数据并开始渲染
3. 用户可通过 PlayerControls 中的弹幕按钮手动开关/搜索
4. 弹幕设置 (透明度/字号/速度) 持久化到 AsyncStorage

## 依赖

无新增第三方依赖，仅使用项目已有的:
- `zustand` — 状态管理
- `react-native` Animated API — 动画渲染
- `@react-native-async-storage/async-storage` — 设置持久化
- `lucide-react-native` — 图标
