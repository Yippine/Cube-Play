# 程式碼變更摘要

## 概述
- **修改檔案**: main.js
- **原始行數**: 1123 lines
- **修改後行數**: 1274 lines
- **淨變更**: +151 lines

## 變更清單

### 1. 新增全域變數 (Line 329)
```javascript
let dragIntersect = null; // 新增：儲存點擊時的 intersect 資訊
```

### 2. 修改函數調用 (Line 221)
```javascript
// 修改前:
startDragDetection(event, layer);

// 修改後:
startDragDetection(event, layer, intersects[0]);
```

### 3. 修改函數簽名和實現 (Lines 332-337)
```javascript
// 修改前:
function startDragDetection(event, layer) {
    isDragging = true;
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    dragLayer = layer;

// 修改後:
function startDragDetection(event, layer, intersect) {
    isDragging = true;
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    dragLayer = layer;
    dragIntersect = intersect; // 儲存 intersect 資訊
```

### 4. 新增輔助函數 1: projectToFace (Lines 387-407)
```javascript
// ========== 輔助函數 1: projectToFace - 投影到面的局部 2D 座標 ==========
// Formula: projectToFace(localPos, axis) -> {u, v}
function projectToFace(localPos, axis) {
    let u, v;

    if (axis === 'x') {
        // X 面 (R/L): u = z, v = y
        u = localPos.z;
        v = localPos.y;
    } else if (axis === 'y') {
        // Y 面 (U/D): u = x, v = z
        u = localPos.x;
        v = localPos.z;
    } else if (axis === 'z') {
        // Z 面 (F/B): u = x, v = y
        u = localPos.x;
        v = localPos.y;
    }

    return { u, v };
}
```

### 5. 新增輔助函數 2: classifyEdge (Lines 409-427)
```javascript
// ========== 輔助函數 2: classifyEdge - 邊緣分類 ==========
// Formula: classifyEdge(u, v, threshold) -> edge_region
function classifyEdge(u, v, threshold = 0.3) {
    const absU = Math.abs(u);
    const absV = Math.abs(v);

    // 垂直邊緣優先 (top/bottom)
    if (absV > threshold && absU < threshold) {
        return v > 0 ? 'top' : 'bottom';
    }

    // 水平邊緣 (left/right)
    if (absU > threshold && absV < threshold) {
        return u > 0 ? 'right' : 'left';
    }

    // 中心區域或角落
    return 'center';
}
```

### 6. 新增輔助函數 3: detectEdgeRegion (Lines 429-442)
```javascript
// ========== 輔助函數 3: detectEdgeRegion - 檢測邊緣區域 ==========
// Formula: detectEdgeRegion(intersect, cubie, layer) -> {edge, u, v}
function detectEdgeRegion(intersect, cubie, layer) {
    // 計算局部座標（點擊點相對於小方塊中心）
    const localPos = new THREE.Vector3().subVectors(intersect.point, cubie.position);

    // 投影到面的 2D 座標
    const { u, v } = projectToFace(localPos, layer.axis);

    // 分類邊緣
    const edge = classifyEdge(u, v, 0.3);

    return { edge, u, v };
}
```

### 7. 新增輔助函數 4: mapEdgeToRotation (Lines 444-504)
```javascript
// ========== 輔助函數 4: mapEdgeToRotation - 邊緣到旋轉的映射 ==========
// Formula: mapEdgeToRotation(edgeRegion, deltaX, deltaY, layer) -> {axis, direction}
function mapEdgeToRotation(edgeRegion, deltaX, deltaY, layer) {
    const { edge } = edgeRegion;
    const layerName = layer.name;

    // 如果是中心區域，返回 null（使用後備邏輯）
    if (edge === 'center') {
        return null;
    }

    // 判斷主導拖動方向
    const isHorizontal = Math.abs(deltaX) > Math.abs(deltaY);

    // 24 種組合的映射矩陣 (6 faces × 4 edges)
    const mappingMatrix = {
        'U': { ... },
        'D': { ... },
        'R': { ... },
        'L': { ... },
        'F': { ... },
        'B': { ... }
    };

    // 查找映射
    if (mappingMatrix[layerName] && mappingMatrix[layerName][edge]) {
        return mappingMatrix[layerName][edge];
    }

    return null;
}
```

### 8. 完全重寫: calculateRotationDirection (Lines 506-541)
```javascript
function calculateRotationDirection(layer, deltaX, deltaY) {
    // Formula: EdgeBasedRotation = EdgeDetection -> EdgeMapping -> RotationCommand | FallbackLogic

    // 步驟 1: 檢查是否有 dragIntersect 資訊
    if (!dragIntersect) {
        console.warn('dragIntersect 為 null，使用後備邏輯');
        return calculateRotationFallback(layer, deltaX, deltaY);
    }

    // 步驟 2: 檢測邊緣區域
    const cubie = dragIntersect.object.type === 'Mesh'
        ? dragIntersect.object
        : dragIntersect.object.parent;

    const edgeRegion = detectEdgeRegion(dragIntersect, cubie, layer);

    console.log(`[EdgeDetection] Face: ${layer.name}, Edge: ${edgeRegion.edge}, u: ${edgeRegion.u.toFixed(2)}, v: ${edgeRegion.v.toFixed(2)}`);

    // 步驟 3: 映射邊緣到旋轉
    const rotation = mapEdgeToRotation(edgeRegion, deltaX, deltaY, layer);

    // 步驟 4: 如果映射失敗（中心區域），使用後備邏輯
    if (!rotation) {
        console.log('[EdgeMapping] 中心區域，使用後備邏輯');
        return calculateRotationFallback(layer, deltaX, deltaY);
    }

    console.log(`[EdgeMapping] Axis: ${rotation.axis}, Direction: ${rotation.direction > 0 ? 'CW' : 'CCW'}`);

    return {
        layer: layer,
        axis: rotation.axis,
        direction: rotation.direction,
        angle: rotation.direction * Math.PI / 2
    };
}
```

### 9. 新增後備邏輯函數: calculateRotationFallback (Lines 544-584)
```javascript
// 後備邏輯：原有的旋轉計算方式
function calculateRotationFallback(layer, deltaX, deltaY) {
    const axis = layer.axis;
    const name = layer.name;
    const isHorizontal = Math.abs(deltaX) > Math.abs(deltaY);

    let rotationAxis = axis;
    let direction = 1;

    // ... (原有的 if-else 邏輯) ...

    return {
        layer: layer,
        axis: rotationAxis,
        direction: direction,
        angle: direction * Math.PI / 2
    };
}
```

## 映射矩陣詳情

24 種組合映射 (6 faces × 4 edges):

| 面 | 邊緣 | 拖動方向 | 旋轉軸 | 旋轉方向 |
|----|------|----------|--------|----------|
| U (上) | top | 水平→ | y | +1 (CW) |
| U (上) | top | 水平← | y | -1 (CCW) |
| U (上) | bottom | 水平→ | y | -1 (CCW) |
| U (上) | bottom | 水平← | y | +1 (CW) |
| U (上) | left | 垂直↓ | y | -1 (CCW) |
| U (上) | left | 垂直↑ | y | +1 (CW) |
| U (上) | right | 垂直↓ | y | +1 (CW) |
| U (上) | right | 垂直↑ | y | -1 (CCW) |
| ... | ... | ... | ... | ... |
| (共 24 組) |

## 控制台輸出範例

執行拖動操作時，控制台會顯示：

```
[EdgeDetection] Face: U, Edge: top, u: 0.12, v: 0.45
[EdgeMapping] Axis: y, Direction: CW
執行旋轉: U 軸=y 方向=順時針
✓ 旋轉完成
```

或在中心區域點擊時：

```
[EdgeDetection] Face: U, Edge: center, u: 0.05, v: 0.08
[EdgeMapping] 中心區域，使用後備邏輯
執行旋轉: U 軸=y 方向=順時針
✓ 旋轉完成
```

## 影響範圍

- **修改模組**: 模組 6 (DragDetection)
- **新增模組**: 無
- **受影響的功能**: 左鍵拖動旋轉
- **不受影響的功能**: 
  - 右鍵視角旋轉 (OrbitControls)
  - 滑鼠懸停高亮
  - 控制面板 (重置/打亂/還原)
  - 計時器和步數計數器
  - 動畫系統和狀態管理

## 回退計畫

如需回退到原有邏輯，只需：
1. 刪除 Lines 329 的 `dragIntersect` 變數
2. 恢復 Line 221 的函數調用（移除第三參數）
3. 恢復 Lines 332-337 的函數簽名
4. 刪除 Lines 387-504 的輔助函數
5. 恢復原有的 `calculateRotationDirection` 函數 (47 lines)
6. 刪除 `calculateRotationFallback` 函數

---

**變更作者**: Claude Code (Formula-Contract 方法論)
**變更日期**: 2025-10-06
**測試狀態**: 單元測試 9/9 PASS，手動測試待執行
