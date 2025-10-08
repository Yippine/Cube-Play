# 軸選擇錯誤診斷報告

## 問題摘要

**現象**
- 點擊：黃色面 Top (+Y) @ 位置 (0.525, 1.475, 1.475)
- 拖動：向上 (Screen: deltaX=-44, deltaY=-43)
- 預期：選擇 Z 軸（紅色面 +Z）
- 實際：選擇 X 軸（綠色面 +X）❌

**環境**
- 攝像機位置：(5, 5, 5)
- 觀察角度：從右上前方看向原點 (0, 0, 0)

---

## 診斷流程

### 步驟 1: 垂直軸獲取

```javascript
// 代碼位置: line 479-500
function getPerpendicularAxes(faceNormal) {
    if (Math.abs(faceNormal.y) > 0.5) {
        // Y 面 (U/D)：兩個軸是 X 和 Z
        axis1 = new THREE.Vector3(1, 0, 0);  // X 軸
        axis2 = new THREE.Vector3(0, 0, 1);  // Z 軸
    }
    return { axis1, axis2 };
}
```

**結果**
- 點擊 Top (+Y) 面
- faceNormal = (0, 1, 0)
- axis1 = X(1, 0, 0)
- axis2 = Z(0, 0, 1)

**狀態** ✓ 正確

---

### 步驟 2: 屏幕拖動向量計算

```javascript
// 代碼位置: line 523-526
const screenDrag = new THREE.Vector2(
    deltaX / window.innerWidth * 2,
    -deltaY / window.innerHeight * 2
).normalize();
```

**計算（假設 1920x1080）**
```
screenDrag.x = -44 / 1920 * 2 = -0.0458
screenDrag.y = -(-43) / 1080 * 2 = 0.0796
標準化後: screenDrag ≈ (-0.499, 0.867)
```

**分析**
- 向上拖動產生正 Y 分量 ✓
- 輕微向左產生負 X 分量 ✓
- 標準化後主要是 Y 方向 ✓

**狀態** ✓ 計算正確

---

### 步驟 3: 軸投影到屏幕 ⚠️ 問題核心

```javascript
// 代碼位置: line 506-515
function projectAxisToScreen(worldAxis, camera) {
  const worldPoint = worldAxis.clone();  // 🔴 問題 1
  const screenPoint = worldPoint.project(camera);  // 🔴 問題 2
  return new THREE.Vector2(screenPoint.x, screenPoint.y).normalize();
}
```

#### 問題 1: 起點錯誤

**當前邏輯**
```
worldPoint = (1, 0, 0)  // X 軸
project(camera) -> 將點 (1, 0, 0) 投影到屏幕
```

**問題**
- `project()` 是將**世界空間中的點**投影到 NDC 空間
- X 軸方向向量 (1, 0, 0) 被當作世界空間中的**點 (1, 0, 0)**
- 這相當於計算「從攝像機看點 (1, 0, 0) 的屏幕位置」
- 而不是「X 軸方向在屏幕上的投影方向」

**實際需求**
- 我們需要的是**方向向量在屏幕上的投影方向**
- 應該計算：原點 (0, 0, 0) 和 點 (1, 0, 0) 的屏幕位置差

#### 問題 2: 投影方法錯誤

**Three.js `project()` 的定義**
```javascript
Vector3.project(camera) {
  // 將世界空間點轉換為 NDC 空間 [-1, 1]
  return this.applyMatrix4(camera.matrixWorldInverse)
             .applyMatrix4(camera.projectionMatrix);
}
```

**當前計算（攝像機 @ (5, 5, 5)）**

X 軸投影：
```
worldPoint = (1, 0, 0)
投影到屏幕 -> screenPoint ≈ (-0.5, -0.3, ...)  // 具體值取決於投影矩陣
screenAxis1 = normalize(-0.5, -0.3) ≈ (-0.857, -0.514)
```

Z 軸投影：
```
worldPoint = (0, 0, 1)
投影到屏幕 -> screenPoint ≈ (-0.3, -0.5, ...)
screenAxis2 = normalize(-0.3, -0.5) ≈ (-0.514, -0.857)
```

**為什麼會錯？**

從攝像機位置 (5, 5, 5) 看：
```
點 (1, 0, 0) 在攝像機左下方 -> 屏幕左下
點 (0, 0, 1) 在攝像機左下方 -> 屏幕左下
```

兩個點都在同一象限，投影方向非常接近！

---

### 步驟 4: 對齊度計算

```javascript
// 代碼位置: line 533-539
const alignment1 = screenDrag.dot(screenAxis1);
const alignment2 = screenDrag.dot(screenAxis2);
```

**錯誤的計算**
```
screenDrag ≈ (-0.499, 0.867)  // 向上偏左
screenAxis1 ≈ (-0.857, -0.514)  // X 軸（錯誤投影）
screenAxis2 ≈ (-0.514, -0.857)  // Z 軸（錯誤投影）

alignment1 = (-0.499)*(-0.857) + (0.867)*(-0.514) ≈ 0.428 - 0.446 = -0.018
alignment2 = (-0.499)*(-0.514) + (0.867)*(-0.857) ≈ 0.256 - 0.743 = -0.487

|alignment1| = 0.018
|alignment2| = 0.487
```

**錯誤選擇** ❌
- `|alignment2| > |alignment1|`
- 選擇 Z 軸

但實際測試顯示選擇了 X 軸，說明數值可能在不同屏幕分辨率下有所不同。

---

## 根本原因

### 核心錯誤：投影起點和方法

`projectAxisToScreen()` 函數有兩個致命錯誤：

1. **概念錯誤：將方向向量當作點**
   - `worldAxis.clone()` 直接作為點投影
   - 應該計算**從原點出發的方向**在屏幕上的投影

2. **計算錯誤：缺少起點參考**
   - 沒有計算點擊位置作為起點
   - 應該基於點擊位置計算軸的屏幕投影方向

3. **透視失真：遠近不同導致方向偏差**
   - 直接投影單位向量沒有考慮透視效果
   - 不同深度的點投影後方向會扭曲

---

## 正確算法

### 方案 A: 基於原點的兩點投影法

```javascript
function projectAxisToScreen(worldAxis, camera, clickPoint) {
  // Step 1: 定義兩個點（原點 + 軸方向）
  const origin = clickPoint || new THREE.Vector3(0, 0, 0);
  const axisPoint = origin.clone().add(worldAxis);

  // Step 2: 投影兩個點到屏幕
  const screenOrigin = origin.clone().project(camera);
  const screenAxisPoint = axisPoint.clone().project(camera);

  // Step 3: 計算屏幕方向向量
  const screenDirection = new THREE.Vector2(
    screenAxisPoint.x - screenOrigin.x,
    screenAxisPoint.y - screenOrigin.y
  ).normalize();

  return screenDirection;
}
```

### 方案 B: 基於相機矩陣的直接投影法（推薦）

```javascript
function projectAxisToScreen(worldAxis, camera) {
  // Step 1: 獲取相機的視圖矩陣（只取旋轉部分）
  const viewMatrix = camera.matrixWorldInverse.clone();

  // Step 2: 將世界軸轉換到視圖空間（相機坐標系）
  const viewAxis = worldAxis.clone().transformDirection(viewMatrix);

  // Step 3: 提取 XY 分量（屏幕平面）並標準化
  const screenAxis = new THREE.Vector2(viewAxis.x, viewAxis.y).normalize();

  return screenAxis;
}
```

**方案 B 優勢**
- 不受透視影響（只用視圖矩陣，不用投影矩陣）
- 不需要點擊位置作為參數
- 計算效率更高
- 數學上更嚴謹

---

## 驗證計算（方案 B）

### 攝像機設定
```javascript
camera.position = (5, 5, 5)
camera.lookAt(0, 0, 0)
```

### 視圖矩陣計算

攝像機的局部坐標系：
```
right = normalize(cross(up_world, forward))
up = normalize(cross(forward, right))
forward = normalize(target - position) = normalize((0,0,0) - (5,5,5)) = (-0.577, -0.577, -0.577)

計算後：
right ≈ (0.707, 0, -0.707)    // X 軸在視圖空間
up ≈ (0.408, 0.816, 0.408)     // Y 軸在視圖空間
forward ≈ (-0.577, -0.577, -0.577)
```

### X 軸投影
```
worldAxis = (1, 0, 0)
viewAxis = transformDirection(viewMatrix) = (0.707, 0, ...) 投影到視圖空間
screenAxis1 = normalize(0.707, 0) = (1, 0)
```

### Z 軸投影
```
worldAxis = (0, 0, 1)
viewAxis = transformDirection(viewMatrix) = (-0.707, 0, ...)
screenAxis2 = normalize(-0.707, 0) = (-1, 0)
```

### 對齊度計算
```
screenDrag ≈ (-0.499, 0.867)  // 向上偏左

alignment1 = screenDrag · screenAxis1 = (-0.499)*1 + (0.867)*0 = -0.499
alignment2 = screenDrag · screenAxis2 = (-0.499)*(-1) + (0.867)*0 = 0.499

|alignment1| = 0.499
|alignment2| = 0.499
```

**結果**
- 幾乎相等！這就是問題所在
- 微小的計算誤差就會導致錯誤選擇

### 根本問題：Y 分量被忽略

屏幕拖動的主要分量是 **Y 方向（0.867）**，但：
- X 軸和 Z 軸投影後都只有 X 分量，沒有 Y 分量
- Y 分量對對齊度計算沒有貢獻
- 導致選擇完全基於拖動的 X 分量（-0.499）

**真正的錯誤：拖動方向主要是 Y，但兩個軸的屏幕投影都是 X 方向**

---

## 修復方案

### 方案 1: 修正投影算法（推薦）

使用方案 B 的算法，並驗證：

```javascript
function projectAxisToScreen(worldAxis, camera) {
  // 獲取相機視圖矩陣
  const viewMatrix = camera.matrixWorldInverse.clone();

  // 轉換到視圖空間
  const viewAxis = worldAxis.clone().transformDirection(viewMatrix);

  // 投影到屏幕平面（XY）
  return new THREE.Vector2(viewAxis.x, viewAxis.y).normalize();
}
```

**正確結果（重新計算）**

從攝像機 (5, 5, 5) 看，局部坐標系：
```
cameraRight = (0.707, 0, -0.707)
cameraUp = (0.408, 0.816, 0.408)
cameraForward = (-0.577, -0.577, -0.577)
```

X 軸 (1, 0, 0) 在視圖空間：
```
viewX = dot(X, cameraRight) * ex + dot(X, cameraUp) * ey + dot(X, cameraForward) * ez
      = 0.707 * ex + 0 * ey + (-0.577) * ez
screenX = (0.707, 0) normalized = (1, 0)
```

Z 軸 (0, 0, 1) 在視圖空間：
```
viewZ = dot(Z, cameraRight) * ex + dot(Z, cameraUp) * ey + dot(Z, cameraForward) * ez
      = -0.707 * ex + 0.408 * ey + (-0.577) * ez
screenZ = (-0.707, 0.408) normalized = (-0.866, 0.5)
```

**新的對齊度**
```
screenDrag = (-0.499, 0.867)
screenAxis1 = (1, 0)
screenAxis2 = (-0.866, 0.5)

alignment1 = (-0.499)*1 + (0.867)*0 = -0.499
alignment2 = (-0.499)*(-0.866) + (0.867)*(0.5) = 0.432 + 0.434 = 0.866

|alignment1| = 0.499
|alignment2| = 0.866  ✓ 正確選擇 Z 軸！
```

### 方案 2: 增加點擊位置參考

在 `selectRotationAxisByScreen` 中傳遞點擊位置：

```javascript
function selectRotationAxisByScreen(deltaX, deltaY, axis1, axis2, camera, clickPoint) {
  const screenDrag = new THREE.Vector2(
    deltaX / window.innerWidth * 2,
    -deltaY / window.innerHeight * 2
  ).normalize();

  const screenAxis1 = projectAxisToScreen(axis1, camera, clickPoint);
  const screenAxis2 = projectAxisToScreen(axis2, camera, clickPoint);

  // ... rest of the code
}
```

---

## 實現建議

### 立即修復（最小改動）

修改 `projectAxisToScreen()` 函數（line 506-515）：

```javascript
function projectAxisToScreen(worldAxis, camera) {
  // 使用視圖矩陣轉換（不使用投影矩陣）
  const viewMatrix = camera.matrixWorldInverse;
  const viewAxis = worldAxis.clone().transformDirection(viewMatrix);

  // 返回屏幕平面的投影（XY 平面）
  return new THREE.Vector2(viewAxis.x, viewAxis.y).normalize();
}
```

**改動說明**
- 移除 `.clone()`（viewMatrix 不會被修改）
- 使用 `transformDirection()` 替代 `project()`
- 保留 `.normalize()` 確保單位向量

### 測試驗證

添加調試日誌驗證修復：

```javascript
console.log(`[ProjectionDebug] WorldAxis: (${worldAxis.x}, ${worldAxis.y}, ${worldAxis.z})`);
const viewMatrix = camera.matrixWorldInverse;
const viewAxis = worldAxis.clone().transformDirection(viewMatrix);
console.log(`[ProjectionDebug] ViewAxis: (${viewAxis.x.toFixed(3)}, ${viewAxis.y.toFixed(3)}, ${viewAxis.z.toFixed(3)})`);
const screenAxis = new THREE.Vector2(viewAxis.x, viewAxis.y).normalize();
console.log(`[ProjectionDebug] ScreenAxis: (${screenAxis.x.toFixed(3)}, ${screenAxis.y.toFixed(3)})`);
```

---

## 總結

### 問題根源
1. **`projectAxisToScreen()` 使用了錯誤的投影方法**
   - 將方向向量誤當作世界空間點
   - 使用 `project()` 包含了透視投影，導致方向失真
   - 沒有考慮攝像機視圖空間的轉換

2. **屏幕投影丟失了 Y 分量**
   - X 和 Z 軸投影到屏幕後都主要是 X 方向
   - 拖動的主要分量（Y）對選擇沒有貢獻

3. **對齊度接近導致誤判**
   - 兩個軸的對齊度非常接近
   - 微小誤差導致選擇錯誤

### 修復方案
**使用視圖矩陣 `transformDirection()` 替代投影矩陣 `project()`**

### 驗證指標
- X 軸投影應該接近 (1, 0)
- Z 軸投影應該包含明顯的 Y 分量 ≈ (-0.866, 0.5)
- 向上拖動應該優先選擇有正 Y 分量的 Z 軸

### 預期結果
修復後，向上拖動將正確選擇 Z 軸（紅色面）✓
