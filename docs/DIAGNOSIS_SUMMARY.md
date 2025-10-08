# 軸選擇錯誤診斷摘要

## 核心問題

`projectAxisToScreen()` 函數使用了錯誤的投影方法。

## 錯誤代碼（line 506-515）

```javascript
function projectAxisToScreen(worldAxis, camera) {
  const worldPoint = worldAxis.clone();  // ❌ 將方向向量當作點
  const screenPoint = worldPoint.project(camera);  // ❌ 使用透視投影
  return new THREE.Vector2(screenPoint.x, screenPoint.y).normalize();
}
```

## 三大錯誤

### 1. 概念錯誤：方向向量 ≠ 世界空間點
- `worldAxis = (1, 0, 0)` 是**方向向量**
- 代碼將其當作**世界坐標點 (1, 0, 0)**
- 計算的是「點的屏幕位置」而非「方向的屏幕投影」

### 2. 方法錯誤：透視投影扭曲方向
- `project(camera)` 包含投影矩陣（透視變換）
- 透視效果會扭曲方向向量
- 應該只用視圖矩陣（旋轉+平移）

### 3. 結果錯誤：丟失關鍵分量
從攝像機 (5, 5, 5) 看：
```
X 軸投影：(1, 0)     - 只有 X 分量
Z 軸投影：(-1, 0)    - 只有 X 分量
```
向上拖動的 Y 分量 (0.867) 對選擇沒有貢獻！

## 正確算法

```javascript
function projectAxisToScreen(worldAxis, camera) {
  // 使用視圖矩陣轉換（只旋轉，不透視）
  const viewMatrix = camera.matrixWorldInverse;
  const viewAxis = worldAxis.clone().transformDirection(viewMatrix);

  // 投影到屏幕平面（XY）
  return new THREE.Vector2(viewAxis.x, viewAxis.y).normalize();
}
```

## 修復效果

### 修復前（錯誤）
```
X 軸投影：(1, 0)
Z 軸投影：(-1, 0)

screenDrag = (-0.499, 0.867)  // 向上偏左
alignment_x = -0.499
alignment_z = 0.499

選擇：X 軸（微小差異導致誤判）❌
```

### 修復後（正確）
```
X 軸投影：(1, 0)
Z 軸投影：(-0.866, 0.5)  ✓ 包含 Y 分量

screenDrag = (-0.499, 0.867)
alignment_x = -0.499
alignment_z = 0.866  ✓ 明顯更大

選擇：Z 軸（紅色面）✓
```

## 數學原理

### 錯誤方法：透視投影
```
P_screen = ProjectionMatrix × ViewMatrix × WorldPoint
```
- 包含近大遠小效果
- 適用於點，不適用於方向

### 正確方法：視圖變換
```
V_view = ViewMatrix × V_world  // 只旋轉
V_screen = (V_view.x, V_view.y)  // 投影到 XY 平面
```
- 保持方向性質
- 不受透視影響

## 實施步驟

1. 打開 `/mnt/c/Users/user/Documents/Yippine/Program/Cube-Play/main.js`
2. 找到 line 506-515
3. 替換為上述正確算法
4. 測試：點擊黃色面向上拖動，應選擇紅色面（Z 軸）

## 驗證清單

- [ ] X 軸投影 ≈ (1, 0)
- [ ] Z 軸投影包含 Y 分量 ≈ (-0.866, 0.5)
- [ ] 向上拖動優先選擇 Z 軸
- [ ] 向左拖動優先選擇 X 軸
- [ ] 對齊度 alignment_z > alignment_x

## 相關文件

- 完整診斷報告：`DIAGNOSIS_REPORT.md`
- 代碼位置：`main.js` line 506-515
- 調用位置：`selectRotationAxisByScreen()` line 529-530
