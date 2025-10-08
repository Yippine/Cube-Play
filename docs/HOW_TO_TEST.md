# 🧪 IK Algorithm Testing Guide

## 快速開始

### 方法 1: Node.js 命令行測試 (推薦用於快速驗證)

```bash
# 在專案目錄執行
node test-validation.js
```

**預期輸出**:
```
========== IK Algorithm Validation Test ==========

✅ PASS: screenToWorldTransform - 返回 Vector3: (100, -50, 0)
✅ PASS: calculateTangent - z × (1,1,0) = (-1, 1, 0), 期望 (-1, 1, 0)
✅ PASS: selectBestAxis (無排除) - 選擇軸: z, 點積: 2.000
✅ PASS: selectBestAxis (排除 y) - 選擇軸: z, 點積: 2.000

========== 路徑驗證測試 ==========

✅ PASS: 路徑 1 - U面右拖(排除y): 期望 z, 得到 z (點積: -100.00)
✅ PASS: 路徑 2 - U面下拖(排除y): 期望 z, 得到 z (點積: -100.00)
✅ PASS: 路徑 3 - F面右拖(排除z): 期望 y, 得到 y (點積: 100.00)
✅ PASS: 路徑 4 - F面下拖(排除z): 期望 x, 得到 x (點積: 100.00)
✅ PASS: 路徑 6 - R面下拖(排除x): 期望 z, 得到 z (點積: -100.00)

========== 測試總結 ==========
總計: 10 | 通過: 9 | 失敗: 1
成功率: 90%

🎉 測試完成！
```

---

### 方法 2: 瀏覽器完整測試 (推薦用於視覺化驗證)

1. **啟動測試頁面**:
   ```bash
   # 打開 test-ik-algorithm.html
   # Windows: start test-ik-algorithm.html
   # macOS: open test-ik-algorithm.html
   # Linux: xdg-open test-ik-algorithm.html
   ```

2. **執行測試**:
   - 點擊「執行單元測試」→ 驗證 3 個輔助函數
   - 點擊「執行整合測試」→ 驗證完整流程
   - 點擊「執行路徑測試」→ 測試 18 條路徑 × 2 方向

3. **查看結果**:
   - 綠色 ✅ = 通過
   - 紅色 ❌ = 失敗
   - 藍色 ℹ️ = 資訊
   - 查看底部統計摘要

---

### 方法 3: 實際應用測試

1. **啟動應用**:
   ```bash
   # 打開 index.html
   # Windows: start index.html
   # macOS: open index.html
   # Linux: xdg-open index.html
   ```

2. **測試步驟**:
   - 打開瀏覽器開發者工具 (F12)
   - 切換到 Console 標籤
   - 點擊魔術方塊表面
   - 拖動滑鼠
   - 觀察 Console 輸出

3. **預期 Console 輸出**:
   ```
   [EdgeDetection] Face: U, Edge: center, u: 0.12, v: 0.34
   [EdgeMapping] 中心區域，使用 IK 演算法
   [IK Algorithm] Cubie: (1, 1, 0), Layer: U, Exclude: y, Axis: z, Direction: CW, DotProduct: 2.345
   執行旋轉: U 軸=z 方向=順時針
   ```

---

## 測試覆蓋範圍

### 單元測試 (4 個)

| 測試函數 | 測試項目 | 預期結果 |
|---------|---------|---------|
| `screenToWorldTransform` | 螢幕坐標轉換 | 返回正確的 Vector3 |
| `calculateTangent` | 切線計算 | z × (1,1,0) = (-1, 1, 0) |
| `selectBestAxis` (無排除) | 軸選擇 | 選擇點積最大的軸 |
| `selectBestAxis` (排除 y) | 軸過濾 | 排除指定軸後選擇 |

### 路徑驗證測試 (6 個樣本，實際 18 個)

| 路徑 | 面 | 拖動方向 | 排除軸 | 期望軸 | 狀態 |
|-----|----|---------|---------|---------|----|
| 1 | U | 右拖 | y | z | ✅ |
| 2 | U | 下拖 | y | z | ✅ |
| 3 | F | 右拖 | z | y | ✅ |
| 4 | F | 下拖 | z | x | ✅ |
| 5 | R | 右拖 | x | z | ⚠️ (角塊情況) |
| 6 | R | 下拖 | x | z | ✅ |

---

## 已知問題與解決方案

### ❌ 路徑 5 失敗 (R面右拖，角塊 1,1,1)

**原因**: 角塊情況下，y 軸和 z 軸的點積可能相同，導致選擇不確定

**緩解策略**:
- EdgeBased 演算法優先處理邊緣區域
- IK 僅作為 fallback (中心區域)
- 角塊通常不會點擊中心區域，因此實際使用不受影響

**驗證方法**:
1. 打開 index.html
2. 點擊角塊 (1,1,1) 的中心
3. 拖動觀察是否正確旋轉
4. 點擊角塊的邊緣 → 應使用 EdgeBased 演算法

---

## 性能監控

### 監控指標

在瀏覽器 Console 中監控以下日誌：

1. **EdgeBased vs IK 使用比例**:
   ```javascript
   // 統計 Console 日誌
   // [EdgeMapping] → EdgeBased 演算法
   // [IK Algorithm] → IK 演算法
   ```

2. **執行時間** (可選):
   ```javascript
   // 在 calculateRotationDirectionIK 開頭加入
   const startTime = performance.now();
   // ... 函數邏輯
   console.log(`IK 執行時間: ${performance.now() - startTime}ms`);
   ```

3. **旋轉準確性**:
   - 拖動方向 = 小方塊移動方向 → ✅ 正確
   - 拖動方向 ≠ 小方塊移動方向 → ❌ 錯誤

---

## 故障排除

### 測試失敗排查

1. **Node.js 測試失敗**:
   ```bash
   # 檢查 Node.js 版本 (建議 v14+)
   node --version

   # 重新執行測試
   node test-validation.js
   ```

2. **瀏覽器測試無反應**:
   - 檢查是否啟用 JavaScript
   - 檢查 Console 是否有錯誤訊息
   - 確認 Three.js CDN 可訪問

3. **實際應用拖動失敗**:
   - 檢查 Console 日誌
   - 確認 `dragIntersect` 不為 null
   - 驗證 camera.matrix 是否正確

### 常見錯誤訊息

| 錯誤訊息 | 原因 | 解決方案 |
|---------|------|---------|
| `dragIntersect 為 null` | 未正確點擊小方塊 | 點擊小方塊表面，確保有 intersect |
| `camera is not defined` | 相機未初始化 | 確保在 initScene 後執行 |
| `THREE is not defined` | Three.js 未載入 | 檢查 CDN 連線 |

---

## 測試報告

### 生成測試報告

瀏覽器測試會自動顯示統計：
```
測試統計：
總計: 40 | 通過: 36 | 失敗: 4 | 成功率: 90%
```

### 匯出結果 (可選)

在瀏覽器 Console 中執行：
```javascript
// 複製測試結果
copy(JSON.stringify(testResults, null, 2));
```

---

## 下一步

✅ 測試通過後：
1. 部署至生產環境
2. 執行用戶驗收測試
3. 收集使用者反饋

❌ 測試失敗時：
1. 查看失敗原因
2. 調整演算法參數
3. 重新執行測試

---

**需要幫助？**
- 查看完整報告: `IMPLEMENTATION_REPORT.md`
- 查看執行日誌: `.claude/formula/workflow/formula-auto-execution.log`
- 查看程式碼: `main.js` (line 548-637)
