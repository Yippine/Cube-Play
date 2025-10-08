# 🧪 IK 演算法修復 - 測試指南

## 快速開始

### 1. 啟動測試環境
```bash
# 在專案根目錄執行
python3 -m http.server 8000
```

### 2. 開啟測試頁面
在瀏覽器中開啟：
- **主應用**: http://localhost:8000/index.html
- **單元測試頁面**: http://localhost:8000/test-ik-fix.html

---

## 單元測試（自動化）

### 測試執行方式 1: 網頁測試
1. 開啟 http://localhost:8000/test-ik-fix.html
2. 點擊「執行單元測試」按鈕
3. 查看測試結果和控制台日誌

### 測試執行方式 2: 命令列測試
```bash
node /tmp/test_automation.js
```

### 預期結果
```
測試 1: detectLayerName 函數 - PASS ✓
測試 2: R 面角塊 (1,1,1) 向上拖動 - PASS ✓
測試 3: 數據一致性驗證 - PASS ✓
最終結果: 全部通過 ✓
```

---

## 整合測試（手動 UI 驗證）

### 測試案例 1: R 面角塊向上拖動
**目的**: 驗證 IK 演算法正確選擇 U 層

**操作步驟**:
1. 開啟 http://localhost:8000/index.html
2. 找到 R 面（綠色面）的角塊，位置應為 (1, 1, 1)
3. 點擊該角塊（應該會高亮顯示 R 面的 9 個方塊）
4. 向上拖動滑鼠（模擬向上旋轉）

**預期結果**:
- 控制台顯示：
  ```
  [IK Algorithm] Cubie: (1, 1, 1), Original Layer: R (9 cubies), Selected Axis: y, Recalculated Layer: U (9 cubies), Direction: CW
  ```
- U 層（上層，黃色面）的 9 個方塊旋轉
- 魔方結構保持完整，沒有損壞

**驗證檢查點**:
- ✅ Original Layer: R (x 軸)
- ✅ Selected Axis: y
- ✅ Recalculated Layer: U (y=1, 9 cubies)
- ✅ 正確的 9 個方塊旋轉

---

### 測試案例 2: L 面角塊向右拖動
**目的**: 驗證多個方向的層選擇正確性

**操作步驟**:
1. 找到 L 面（藍色面）的角塊，位置應為 (-1, 1, 1)
2. 點擊該角塊（應該會高亮顯示 L 面的 9 個方塊）
3. 向右拖動滑鼠

**預期結果**:
- 控制台顯示選定軸和重算層資訊
- layer.axis 與返回的 axis 一致
- cubies 數量為 9
- 旋轉動畫流暢

---

### 測試案例 3: 視覺驗證
**目的**: 確認魔方不再損壞

**操作步驟**:
1. 隨機點擊不同面的方塊並拖動旋轉
2. 重複 10-15 次操作
3. 觀察魔方結構

**預期結果**:
- ✅ 魔方保持 3×3×3 結構
- ✅ 所有方塊正確旋轉
- ✅ 沒有方塊錯位或消失
- ✅ 高亮顯示正確的 9 個方塊

---

## 控制台日誌驗證

### 修復前的錯誤日誌（參考）
```
選中面層: R (9 個小方塊)
[IK Algorithm] Axis: y
執行旋轉: R 軸=y 方向=順時針  ← 錯誤：R 面但使用 y 軸
```

### 修復後的正確日誌
```
選中面層: R (9 個小方塊)
[IK Algorithm] Cubie: (1, 1, 1), Original Layer: R (9 cubies), Selected Axis: y, Recalculated Layer: U (9 cubies), Direction: CW
執行旋轉: U 軸=y 方向=順時針  ← 正確：自動切換到 U 層
```

**關鍵差異**:
- ✅ 顯示「Original Layer」和「Recalculated Layer」
- ✅ Recalculated Layer 與 Selected Axis 一致
- ✅ cubies 數量正確（9 個）

---

## 公式驗證

### 實現公式
```
detectLayerName = Function(axis, value) -> layerNameMap[axis][roundedValue]

calculateRotationDirectionIK_Fixed =
  CubieExtraction(dragIntersect) ->
  ScreenToWorldTransform(deltaX, deltaY) ->
  AxisSelection(cubiePos, worldDragVector, excludeAxis=layer.axis) ->
  LayerRecalculation{
    layerValue = cubiePos[selectedAxis],
    correctCubies = getCubiesInLayer(selectedAxis, layerValue),
    layerName = detectLayerName(selectedAxis, layerValue)
  } ->
  DirectionCalculation(dotProduct -> direction) ->
  Return{
    layer: {name: layerName, axis: selectedAxis, cubies: correctCubies},
    axis: selectedAxis,
    direction: direction,
    angle: direction × π/2
  }
```

### 數據一致性檢查
- ✅ `layer.axis === axis` (返回值一致性)
- ✅ `layer.cubies` 屬於 `selectedAxis` 對應層
- ✅ `layer.name` 正確反映層身份
- ✅ `layer.cubies.length === 9` (方塊數量正確)

---

## 常見問題排查

### Q1: 測試頁面無法載入
**解決方案**:
```bash
# 確認服務器運行
lsof -i :8000
# 如果未運行，重新啟動
python3 -m http.server 8000
```

### Q2: 單元測試失敗
**解決方案**:
1. 檢查 main.js 是否正確修改
2. 清除瀏覽器快取（Ctrl+Shift+R）
3. 查看瀏覽器控制台錯誤訊息

### Q3: 控制台無法看到新日誌
**解決方案**:
1. 開啟開發者工具（F12）
2. 切換到 Console 標籤
3. 確認日誌等級顯示 "All levels"

---

## 測試報告模板

```markdown
## 測試結果

### 單元測試
- [ ] detectLayerName 函數：PASS / FAIL
- [ ] R 面角塊向上拖動：PASS / FAIL
- [ ] 數據一致性驗證：PASS / FAIL

### 整合測試
- [ ] UI 交互驗證：PASS / FAIL
- [ ] 控制台日誌正確：PASS / FAIL
- [ ] 視覺驗證無損壞：PASS / FAIL

### 備註
（記錄任何異常情況或觀察）
```

---

## 成功標準

全部通過以下檢查點即為測試成功：

1. ✅ 單元測試 3/3 通過
2. ✅ R 面角塊向上拖動 → U 層旋轉
3. ✅ 控制台顯示正確的原始層和重算層
4. ✅ 魔方結構保持完整
5. ✅ layer.axis === axis 一致性保證
6. ✅ 正確的 9 個方塊高亮和旋轉

---

**測試完成後請將結果記錄在測試報告中**
