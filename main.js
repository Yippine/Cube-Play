// Three.js 魔術方塊應用 - 入口文件
// Formula: FunctionalSystem = Scene3D + Cube3x3x3 + OrbitControls + AnimationLoop

// 檢查 Three.js 是否載入成功
if (typeof THREE === 'undefined') {
    console.error('Three.js 未成功載入！');
    alert('Three.js 載入失敗，請檢查網路連線或 CDN 可用性。');
}


console.log('Three.js 版本:', THREE.REVISION);
console.log('應用初始化中...');

// ========== 模組 1: SceneManager - 場景管理 ==========
// Formula: Scene3D = Camera + Lights + Renderer

let scene, camera, renderer, controls;
let cubeGroup;
let isAnimating = false;

function initScene() {
    // 創建場景
    scene = new THREE.Scene();
    // 設置透明背景，讓 CSS 漸層背景可見
    scene.background = null;

    // 創建相機 - PerspectiveCamera(fov, aspect, near, far)
    const fov = 75;
    const aspect = window.innerWidth / window.innerHeight;
    const near = 0.1;
    const far = 1000;
    camera = new THREE.PerspectiveCamera(fov, aspect, near, far);
    camera.position.set(5, 5, 5);
    camera.lookAt(0, 0, 0);

    // 創建渲染器
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    document.getElementById('canvas-container').appendChild(renderer.domElement);

    // 添加光源 - 環境光
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    // 添加光源 - 方向光
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(10, 10, 10);
    scene.add(directionalLight);

    console.log('✓ Scene3D 初始化完成');
}

// ========== 模組 2: CubeBuilder - 魔術方塊建構 ==========
// Formula: Cube3x3x3 = ∫[i=0->26](Cubie(Geometry × Material × Position))

function buildRubiksCube() {
    cubeGroup = new THREE.Group();

    // 魔術方塊配色
    const faceColors = {
        yellow: 0xffff00,  // 上面 - 黃色
        white: 0xffffff,   // 下面 - 純白色
        red: 0xff0000,     // 前面 - 紅色 (+Z)
        orange: 0xff6600,  // 後面 - 鮮豔橙色 (-Z)
        green: 0x00ff00,   // 右面 - 綠色 (+X)
        blue: 0x1e90ff     // 左面 - 淺藍色 (-X)
    };

    const cubeSize = 0.95; // 小方塊大小（留 0.05 間隙）
    const spacing = 1.0;   // 方塊間距

    // 生成 3×3×3 = 27 個小方塊
    for (let x = -1; x <= 1; x++) {
        for (let y = -1; y <= 1; y++) {
            for (let z = -1; z <= 1; z++) {
                // 創建小方塊幾何體
                const geometry = new THREE.BoxGeometry(cubeSize, cubeSize, cubeSize);

                // 為每個面創建不同顏色的材質
                const materials = [
                    new THREE.MeshBasicMaterial({ color: x === 1 ? faceColors.green : 0x000000 }),  // 右面 (+X)
                    new THREE.MeshBasicMaterial({ color: x === -1 ? faceColors.blue : 0x000000 }),   // 左面 (-X)
                    new THREE.MeshBasicMaterial({ color: y === 1 ? faceColors.yellow : 0x000000 }),  // 上面 (+Y)
                    new THREE.MeshBasicMaterial({ color: y === -1 ? faceColors.white : 0x000000 }),  // 下面 (-Y)
                    new THREE.MeshBasicMaterial({ color: z === 1 ? faceColors.red : 0x000000 }),     // 前面 (+Z)
                    new THREE.MeshBasicMaterial({ color: z === -1 ? faceColors.orange : 0x000000 })  // 後面 (-Z)
                ];

                const cube = new THREE.Mesh(geometry, materials);
                cube.position.set(x * spacing, y * spacing, z * spacing);

                // 添加黑色邊框
                const edges = new THREE.EdgesGeometry(geometry);
                const edgeMaterial = new THREE.LineBasicMaterial({ color: 0x000000, linewidth: 2 });
                const edgeLines = new THREE.LineSegments(edges, edgeMaterial);
                cube.add(edgeLines);

                cubeGroup.add(cube);
            }
        }
    }

    scene.add(cubeGroup);
    console.log('✓ Cube3x3x3 建構完成 (27 個小方塊)');
}

// ========== 模組 3: ControlManager - 交互控制 ==========
// Formula: OrbitControls(target, enableDamping)

function initControls() {
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enableZoom = true;
    controls.enablePan = false;
    controls.minDistance = 3;
    controls.maxDistance = 15;

    // 完全移除視角限制，允許完全自由旋轉
    controls.minPolarAngle = 0;
    controls.maxPolarAngle = Math.PI;
    controls.minAzimuthAngle = -Infinity;
    controls.maxAzimuthAngle = Infinity;

    // 修改為右鍵控制視角旋轉
    controls.mouseButtons = {
        LEFT: null,  // 左鍵不控制 OrbitControls
        MIDDLE: THREE.MOUSE.DOLLY,  // 中鍵縮放
        RIGHT: THREE.MOUSE.ROTATE    // 右鍵旋轉視角
    };

    console.log('✓ OrbitControls 初始化完成');
}

// ========== 模組 5: ClickDetection - 點擊檢測系統 ==========
// Formula: ClickSystem = Raycaster(Camera, MousePosition) × EventListener(click|mousedown) × LayerIdentifier(Cubie -> FaceLayer) × HighlightRenderer(SelectedLayer)

let raycaster, mouse;
let selectedLayer = null;
let hoveredCubies = [];

// ========== 模組 5.1: 純粹高亮系統 (Pure Highlight System) ==========
// Formula: PureHighlightSystem = SingleFaceHighlight + DragLayerHighlight × ~(ExecuteRotation)

// 狀態管理
let highlightedFace = { cubie: null, materialIndex: null, originalColor: null };
let highlightedLayer = { cubies: [], originalColors: new Map() };
let dragStartPos = { x: 0, y: 0 };
let clickedCubie = null;
let clickedFaceNormal = null;

function initRaycaster() {
    raycaster = new THREE.Raycaster();
    mouse = new THREE.Vector2();

    // 綁定滑鼠點擊事件（使用捕獲模式優先處理左鍵）
    renderer.domElement.addEventListener('mousedown', onMouseDown, true);
    renderer.domElement.addEventListener('mousemove', onMouseMove, false);

    console.log('✓ Raycaster 點擊檢測系統初始化完成');
}

function onMouseMove(event) {
    // [已移除] 舊的懸停邏輯 - 將在階段 1 重新實現純粹高亮功能
    // 避免在動畫期間響應
    if (isAnimating) return;

    // 轉換為標準化設備座標 (NDC)
    // mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    // mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    // 設置射線
    // raycaster.setFromCamera(mouse, camera);

    // 檢測交集
    // const intersects = raycaster.intersectObjects(cubeGroup.children, true);

    // 清除之前的懸停效果
    // clearHoverEffect();

    // [已註解] 舊的層識別和懸停效果
    // if (intersects.length > 0) {
    //     let cubie = intersects[0].object;
    //     if (cubie.type === 'LineSegments' && cubie.parent && cubie.parent.type === 'Mesh') {
    //         cubie = cubie.parent;
    //     }
    //     if (cubie.type === 'Mesh') {
    //         const layer = identifyFaceLayer(cubie);
    //         if (layer) {
    //             applyHoverEffect(layer);
    //         }
    //     }
    // }
}

function onMouseDown(event) {
    // 只響應左鍵（button === 0）
    if (event.button !== 0) return;
    // 避免在動畫期間響應
    if (isAnimating) return;

    // 阻止事件傳播，避免與 OrbitControls 衝突
    event.preventDefault();
    event.stopPropagation();

    // 轉換為標準化設備座標 (NDC)
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    // 設置射線
    raycaster.setFromCamera(mouse, camera);

    // 檢測交集
    const intersects = raycaster.intersectObjects(cubeGroup.children, true);
    if (intersects.length > 0) {
        // 找到第一個 Mesh 類型的交集(跳過 LineSegments)
        let meshIntersect = null;
        for (let i = 0; i < intersects.length; i++) {
            if (intersects[i].object.type === 'Mesh') {
                meshIntersect = intersects[i];
                break;
            }
        }

        if (meshIntersect) {
            const cubie = meshIntersect.object;
            // [新] 階段 1: 純粹高亮功能
            const faceIndex = meshIntersect.faceIndex;
            const materialIndex = mapFaceIndexToMaterialIndex(faceIndex);

            // 高亮單面
            highlightSingleFace(cubie, materialIndex);

            // 記錄點擊信息(供拖動使用)
            clickedCubie = cubie;
            clickedFaceNormal = getClickedFaceNormal(meshIntersect, cubie.position, null);
            dragStartPos.x = event.clientX;
            dragStartPos.y = event.clientY;

            // 開始監聽拖動
            document.addEventListener('mousemove', onMouseMovePreview, false);
            document.addEventListener('mouseup', onMouseUpClear, false);

            console.log(`[Click] faceIndex=${faceIndex}, materialIndex=${materialIndex}`);
        }
    }
}

// [已移除] identifyFaceLayer - 舊的面層識別邏輯
// function identifyFaceLayer(cubie) {
//     const pos = cubie.position;
//     const threshold = 0.5;
//     if (Math.abs(pos.x - 1) < threshold) {
//         return { axis: 'x', direction: 1, name: 'R', cubies: getCubiesInLayer('x', 1) };
//     } else if (Math.abs(pos.x + 1) < threshold) {
//         return { axis: 'x', direction: -1, name: 'L', cubies: getCubiesInLayer('x', -1) };
//     } else if (Math.abs(pos.y - 1) < threshold) {
//         return { axis: 'y', direction: 1, name: 'U', cubies: getCubiesInLayer('y', 1) };
//     } else if (Math.abs(pos.y + 1) < threshold) {
//         return { axis: 'y', direction: -1, name: 'D', cubies: getCubiesInLayer('y', -1) };
//     } else if (Math.abs(pos.z - 1) < threshold) {
//         return { axis: 'z', direction: 1, name: 'F', cubies: getCubiesInLayer('z', 1) };
//     } else if (Math.abs(pos.z + 1) < threshold) {
//         return { axis: 'z', direction: -1, name: 'B', cubies: getCubiesInLayer('z', -1) };
//     }
//     return null;
// }

function getCubiesInLayer(axis, value) {
    // Formula: LayerFilter = cubeGroup.children -> filter(cubie.position[axis] === value)
    const threshold = 0.5;
    const cubies = [];

    cubeGroup.children.forEach(child => {
        if (child.type === 'Mesh') {
            const pos = child.position;
            if (axis === 'x' && Math.abs(pos.x - value) < threshold) {
                cubies.push(child);
            } else if (axis === 'y' && Math.abs(pos.y - value) < threshold) {
                cubies.push(child);
            } else if (axis === 'z' && Math.abs(pos.z - value) < threshold) {
                cubies.push(child);
            }
        }
    });

    return cubies;
}

// ========== A. 點擊面高亮功能 (Click Face Highlight) ==========

/**
 * faceIndex 映射到材質索引
 * Formula: MaterialIndex = ⌊FaceIndex / 2⌋
 */
function mapFaceIndexToMaterialIndex(faceIndex) {
    return Math.floor(faceIndex / 2);
}

// 發光邊框狀態
let glowEdge = null;

/**
 * 高亮單個面 - 使用發光邊框方案
 * Formula: HighlightFace = save(OriginalState) -> create(GlowEdge) -> store(State)
 */
function highlightSingleFace(cubie, materialIndex) {
    // 清除之前的單面高亮
    if (highlightedFace.cubie) {
        clearSingleFaceHighlight();
    }

    // 創建發光邊框 - 業界最佳實踐
    const geometry = cubie.geometry;
    const edges = new THREE.EdgesGeometry(geometry);
    const edgeMaterial = new THREE.LineBasicMaterial({
        color: 0x00FFFF,  // 青色發光
        linewidth: 3      // 較粗的線條
    });
    glowEdge = new THREE.LineSegments(edges, edgeMaterial);

    // 稍微放大邊框以確保可見
    glowEdge.scale.set(1.02, 1.02, 1.02);
    cubie.add(glowEdge);

    // 保存狀態
    highlightedFace.cubie = cubie;
    highlightedFace.materialIndex = materialIndex;

    console.log(`[SingleFaceHighlight] 發光邊框高亮: materialIndex=${materialIndex}, color=cyan`);
}

/**
 * 清除單面高亮
 * Formula: ClearHighlight = remove(GlowEdge) -> reset(State)
 */
function clearSingleFaceHighlight() {
    if (highlightedFace.cubie && glowEdge) {
        highlightedFace.cubie.remove(glowEdge);
        glowEdge.geometry.dispose();
        glowEdge.material.dispose();
        glowEdge = null;

        console.log(`[SingleFaceHighlight] 清除發光邊框`);
    }

    // 清除狀態
    highlightedFace.cubie = null;
    highlightedFace.materialIndex = null;
    highlightedFace.originalColor = null;
}

// [已移除] selectLayer - 舊的層選擇邏輯
// function selectLayer(layer) {
//     clearSelection();
//     selectedLayer = layer;
//     applyHighlight(layer.cubies);
//     console.log(`✓ 選中面層: ${layer.name} (${layer.cubies.length} 個小方塊)`);
// }

// [已移除] applyHighlight - 舊版層高亮實現
// function applyHighlight(cubies) {
//     cubies.forEach(cubie => {
//         cubie.userData.originalOpacity = cubie.userData.originalOpacity || [];
//         cubie.material.forEach((mat, index) => {
//             if (!cubie.userData.originalOpacity[index]) {
//                 cubie.userData.originalOpacity[index] = mat.opacity;
//             }
//             if (mat.color.getHex() !== 0x000000) {
//                 mat.transparent = true;
//                 mat.opacity = 0.7;
//             }
//         });
//     });
// }

function applyHoverEffect(layer) {
    hoveredCubies = layer.cubies;
    // MeshBasicMaterial 不支持 emissive，暫時禁用懸停視覺效果
}

function clearHoverEffect() {
    hoveredCubies = [];
    // MeshBasicMaterial 不支持 emissive，懸停視覺效果已禁用
}

// ========== B. 拖動層高亮功能 (Drag Layer Highlight) ==========

/**
 * 高亮層(不執行旋轉)
 * Formula: HighlightLayer = clearPreviousLayer -> saveColors -> applyOpacity(0.6) -> storeState
 */
function highlightLayer(cubies) {
    // 清除之前的層高亮(不清除單面高亮,讓用戶看到點擊的面)
    clearLayerHighlight();

    // 保存原始顏色和透明度
    cubies.forEach(cubie => {
        cubie.material.forEach((mat, index) => {
            const key = cubie.uuid + '-' + index;
            highlightedLayer.originalColors.set(key, {
                color: mat.color.clone(),
                opacity: mat.opacity,
                transparent: mat.transparent
            });

            // 應用半透明效果 - 使用更明顯的透明度
            if (mat.color.getHex() !== 0x000000) {
                mat.transparent = true;
                mat.opacity = 0.6;  // 更低的透明度使效果更明顯
            }
        });
    });

    // 保存狀態
    highlightedLayer.cubies = cubies;

    console.log(`[LayerHighlight] 高亮層: ${cubies.length} 個方塊, opacity=0.6`);
}

/**
 * 清除層高亮
 * Formula: ClearLayerHighlight = restore(colors + opacity) -> reset(State)
 */
function clearLayerHighlight() {
    if (highlightedLayer.cubies.length > 0) {
        highlightedLayer.cubies.forEach(cubie => {
            cubie.material.forEach((mat, index) => {
                const key = cubie.uuid + '-' + index;
                const original = highlightedLayer.originalColors.get(key);
                if (original) {
                    mat.color.copy(original.color);
                    mat.opacity = original.opacity;
                    mat.transparent = original.transparent;
                }
            });
        });

        console.log(`[LayerHighlight] 清除層高亮`);
    }

    // 清除狀態
    highlightedLayer.cubies = [];
    highlightedLayer.originalColors.clear();
}

/**
 * 清除所有高亮
 */
function clearAllHighlights() {
    clearSingleFaceHighlight();
    clearLayerHighlight();
}

function clearSelection() {
    if (selectedLayer) {
        selectedLayer.cubies.forEach(cubie => {
            cubie.material.forEach((mat, index) => {
                const originalOpacity = cubie.userData.originalOpacity?.[index] || 1;
                mat.opacity = originalOpacity;
                mat.transparent = originalOpacity < 1;
            });
        });
        selectedLayer = null;
    }
}

// ========== 模組 6: DragDetection - 拖拽檢測與方向判斷 ==========
// Formula: DragSystem = EventListener(mousedown + mousemove + mouseup) × DragVector(Δx, Δy) × DirectionAlgorithm(Vector -> Axis + Clockwise|CCW) × ThresholdValidation(minDistance)

let isDragging = false;
let dragStartX = 0;
let dragStartY = 0;
let dragLayer = null;
let dragIntersect = null; // 新增：儲存點擊時的 intersect 資訊
let dragFaceNormal = null; // 新增：保存點擊的面法向量
let dragRotationAxes = null; // 新增：保存兩個旋轉軸
const DRAG_THRESHOLD = 30; // 最小拖拽距離（像素）

/**
 * 獲取點擊的面法向量（世界坐標系）
 * @param {Object} intersect - raycaster 返回的 intersect 對象
 * @param {THREE.Vector3} cubiePosition - 小方塊的位置
 * @param {Object} layer - identifyFaceLayer 的結果（備用）
 * @returns {THREE.Vector3} 面法向量（世界坐標系）
 */
function getClickedFaceNormal(intersect, cubiePosition, layer) {
    // 方案 1: 嘗試從 intersect.face 獲取
    if (intersect.face && intersect.face.normal) {
        // 轉換到世界坐標系
        const worldNormal = intersect.face.normal.clone();
        intersect.object.localToWorld(worldNormal);

        // 規範化為單位向量
        worldNormal.sub(intersect.object.position).normalize();

        console.log(`[FaceNormal] From intersect.face: (${worldNormal.x.toFixed(2)}, ${worldNormal.y.toFixed(2)}, ${worldNormal.z.toFixed(2)})`);
        return worldNormal;
    }

    // 方案 2: 備用計算（從點擊點和 cubie 中心）
    const clickPoint = intersect.point.clone();
    const normal = new THREE.Vector3().subVectors(clickPoint, cubiePosition).normalize();

    // 規範化到最近的軸向量
    const absX = Math.abs(normal.x);
    const absY = Math.abs(normal.y);
    const absZ = Math.abs(normal.z);

    console.log(`[FaceNormal DEBUG] Click point: (${clickPoint.x.toFixed(3)}, ${clickPoint.y.toFixed(3)}, ${clickPoint.z.toFixed(3)})`);
    console.log(`[FaceNormal DEBUG] Cubie position: (${cubiePosition.x.toFixed(3)}, ${cubiePosition.y.toFixed(3)}, ${cubiePosition.z.toFixed(3)})`);
    console.log(`[FaceNormal DEBUG] Raw normal: (${normal.x.toFixed(3)}, ${normal.y.toFixed(3)}, ${normal.z.toFixed(3)})`);
    console.log(`[FaceNormal DEBUG] Abs values: X=${absX.toFixed(3)}, Y=${absY.toFixed(3)}, Z=${absZ.toFixed(3)}`);

    // 新方法：計算點擊點到 cubie 每個面的距離
    const cubeSize = 0.95;
    const halfSize = cubeSize / 2;

    // 計算到 6 個面的距離
    const distToRightFace = Math.abs(clickPoint.x - (cubiePosition.x + halfSize));   // +X 面
    const distToLeftFace = Math.abs(clickPoint.x - (cubiePosition.x - halfSize));    // -X 面
    const distToTopFace = Math.abs(clickPoint.y - (cubiePosition.y + halfSize));     // +Y 面
    const distToBottomFace = Math.abs(clickPoint.y - (cubiePosition.y - halfSize));  // -Y 面
    const distToFrontFace = Math.abs(clickPoint.z - (cubiePosition.z + halfSize));   // +Z 面
    const distToBackFace = Math.abs(clickPoint.z - (cubiePosition.z - halfSize));    // -Z 面

    console.log(`[FaceNormal DEBUG] Distances: Right=${distToRightFace.toFixed(3)}, Left=${distToLeftFace.toFixed(3)}, Top=${distToTopFace.toFixed(3)}, Bottom=${distToBottomFace.toFixed(3)}, Front=${distToFrontFace.toFixed(3)}, Back=${distToBackFace.toFixed(3)}`);

    // 找到距離最小的面
    const faces = [
        { name: 'Right (+X)', dist: distToRightFace, normal: new THREE.Vector3(1, 0, 0) },
        { name: 'Left (-X)', dist: distToLeftFace, normal: new THREE.Vector3(-1, 0, 0) },
        { name: 'Top (+Y)', dist: distToTopFace, normal: new THREE.Vector3(0, 1, 0) },
        { name: 'Bottom (-Y)', dist: distToBottomFace, normal: new THREE.Vector3(0, -1, 0) },
        { name: 'Front (+Z)', dist: distToFrontFace, normal: new THREE.Vector3(0, 0, 1) },
        { name: 'Back (-Z)', dist: distToBackFace, normal: new THREE.Vector3(0, 0, -1) }
    ];

    // 先按距離排序
    faces.sort((a, b) => a.dist - b.dist);

    // 找出距離最小的所有面（考慮浮點誤差）
    const minDist = faces[0].dist;
    const tolerance = 0.001;
    const closestFaces = faces.filter(f => f.dist <= minDist + tolerance);

    console.log(`[FaceNormal DEBUG] Closest faces count: ${closestFaces.length}, distances: ${closestFaces.map(f => f.dist.toFixed(3)).join(', ')}`);

    /**
     * 獲取面法向量的軸優先級
     * @param {THREE.Vector3} normal - 面法向量
     * @returns {number} 優先級 (Y軸=3, X軸=2, Z軸=1)
     */
    function getAxisPriority(normal) {
        if (Math.abs(normal.y) > 0.9) return 3;  // Y 軸（上下面）優先級最高
        if (Math.abs(normal.x) > 0.9) return 2;  // X 軸（左右面）優先級中等
        if (Math.abs(normal.z) > 0.9) return 1;  // Z 軸（前後面）優先級最低
        return 0;  // 非標準軸向量
    }

    let selectedFace;

    if (closestFaces.length === 1) {
        // 只有一個最近的面，直接選擇
        selectedFace = closestFaces[0];
    } else {
        // 多個面距離相同（角或邊），使用攝影機視角判斷
        // 計算攝影機到點擊點的方向
        const cameraPos = camera.position.clone();
        const viewDirection = new THREE.Vector3().subVectors(clickPoint, cameraPos).normalize();

        console.log(`[FaceNormal DEBUG] Camera position: (${cameraPos.x.toFixed(2)}, ${cameraPos.y.toFixed(2)}, ${cameraPos.z.toFixed(2)})`);
        console.log(`[FaceNormal DEBUG] View direction: (${viewDirection.x.toFixed(3)}, ${viewDirection.y.toFixed(3)}, ${viewDirection.z.toFixed(3)})`);

        // 計算每個候選面與視線的對齊度，以及屏幕投影面積（粗略估計）
        closestFaces.forEach(face => {
            // 面法向量需要指向攝影機方向（與視線相反）
            face.alignment = -face.normal.dot(viewDirection);

            // 計算面在屏幕上的「重要性」：alignment * 相機到面中心的距離
            // 距離越近、對齊度越高 = 越重要
            const faceCenterWorld = cubiePosition.clone().add(face.normal.clone().multiplyScalar(0.475));
            const distToFaceCenter = cameraPos.distanceTo(faceCenterWorld);
            face.importance = face.alignment / distToFaceCenter;

            // 計算軸優先級
            face.axisPriority = getAxisPriority(face.normal);

            console.log(`[FaceNormal DEBUG] ${face.name}: alignment=${face.alignment.toFixed(3)}, dist=${distToFaceCenter.toFixed(3)}, importance=${face.importance.toFixed(4)}, axisPriority=${face.axisPriority}`);
        });

        // 排序邏輯：importance 降序 -> 軸優先級降序 -> alignment 降序
        closestFaces.sort((a, b) => {
            // 第一排序：importance
            const importanceDiff = b.importance - a.importance;
            if (Math.abs(importanceDiff) > 0.001) {
                return importanceDiff;
            }

            // 第二排序：軸優先級（Y > X > Z）
            const priorityDiff = b.axisPriority - a.axisPriority;
            if (priorityDiff !== 0) {
                return priorityDiff;
            }

            // 第三排序：alignment
            return b.alignment - a.alignment;
        });
        selectedFace = closestFaces[0];

        console.log(`[FaceNormal] Multiple faces at same distance, selected by sorting logic: ${selectedFace.name} (importance=${selectedFace.importance.toFixed(4)}, axisPriority=${selectedFace.axisPriority})`);
    }

    console.log(`[FaceNormal] Selected: ${selectedFace.name}`);
    console.log(`[FaceNormal] Selected normal: (${selectedFace.normal.x}, ${selectedFace.normal.y}, ${selectedFace.normal.z})`);

    return selectedFace.normal;
}

/**
 * 獲取垂直於面法向量的兩個旋轉軸
 * @param {THREE.Vector3} faceNormal - 面法向量
 * @returns {{axis1: THREE.Vector3, axis2: THREE.Vector3}} 兩個垂直軸
 */
function getPerpendicularAxes(faceNormal) {
    let axis1, axis2;

    // 根據面法向量確定兩個垂直軸
    if (Math.abs(faceNormal.y) > 0.5) {
        // Y 面 (U/D)：兩個軸是 X 和 Z
        axis1 = new THREE.Vector3(1, 0, 0);
        axis2 = new THREE.Vector3(0, 0, 1);
    } else if (Math.abs(faceNormal.x) > 0.5) {
        // X 面 (R/L)：兩個軸是 Y 和 Z
        axis1 = new THREE.Vector3(0, 1, 0);
        axis2 = new THREE.Vector3(0, 0, 1);
    } else {
        // Z 面 (F/B)：兩個軸是 X 和 Y
        axis1 = new THREE.Vector3(1, 0, 0);
        axis2 = new THREE.Vector3(0, 1, 0);
    }

    console.log(`[PerpendicularAxes] Face: (${faceNormal.x}, ${faceNormal.y}, ${faceNormal.z}), Axes: (${axis1.x},${axis1.y},${axis1.z}) & (${axis2.x},${axis2.y},${axis2.z})`);

    return { axis1, axis2 };
}

/**
 * 將世界空間軸投影到屏幕空間
 * Formula: ProjectToScreen(WorldAxis, Camera) -> ScreenAxis2D
 */
function projectAxisToScreen(worldAxis, camera) {
  // 獲取視圖矩陣
  const viewMatrix = camera.matrixWorldInverse;

  // 將世界空間方向向量轉換到視圖空間
  const viewAxis = worldAxis.clone().transformDirection(viewMatrix);

  // 返回 2D 屏幕向量（標準化）
  return new THREE.Vector2(viewAxis.x, viewAxis.y).normalize();
}

/**
 * 基於屏幕空間的軸選擇
 * Formula: SelectAxisByScreenAlignment(ScreenDrag, axis1, axis2, camera) -> SelectedAxis
 */
function selectRotationAxisByScreen(deltaX, deltaY, axis1, axis2, camera) {
  // Step 1: 創建標準化屏幕拖動向量
  const screenDrag = new THREE.Vector2(
    deltaX / window.innerWidth * 2,
    -deltaY / window.innerHeight * 2
  ).normalize();

  // Step 2: 投影兩個軸到屏幕空間
  const screenAxis1 = projectAxisToScreen(axis1, camera);
  const screenAxis2 = projectAxisToScreen(axis2, camera);

  // Step 3: 計算對齊度
  const alignment1 = screenDrag.dot(screenAxis1);
  const alignment2 = screenDrag.dot(screenAxis2);

  console.log(`[ScreenProjection] ScreenDrag: (${screenDrag.x.toFixed(3)}, ${screenDrag.y.toFixed(3)})`);
  console.log(`[ScreenProjection] ScreenAxis1: (${screenAxis1.x.toFixed(3)}, ${screenAxis1.y.toFixed(3)})`);
  console.log(`[ScreenProjection] ScreenAxis2: (${screenAxis2.x.toFixed(3)}, ${screenAxis2.y.toFixed(3)})`);
  console.log(`[ScreenProjection] Alignments: axis1=${alignment1.toFixed(3)}, axis2=${alignment2.toFixed(3)}`);

  // Step 4: 選擇對齊度絕對值較大的軸
  let selectedAxis, direction, axisName;

  if (Math.abs(alignment1) > Math.abs(alignment2)) {
    selectedAxis = axis1;
    direction = alignment1 > 0 ? -1 : 1;
    axisName = axis1.x !== 0 ? 'x' : (axis1.y !== 0 ? 'y' : 'z');
  } else {
    selectedAxis = axis2;
    direction = alignment2 > 0 ? -1 : 1;
    axisName = axis2.x !== 0 ? 'x' : (axis2.y !== 0 ? 'y' : 'z');
  }

  console.log(`[ScreenProjection] Selected: ${axisName}, Direction: ${direction > 0 ? 'CW' : 'CCW'}`);

  return { axis: selectedAxis, direction, axisName };
}

/**
 * 選擇旋轉軸並確定方向（基於投影）
 * @param {THREE.Vector3} dragVector - 世界空間拖動向量
 * @param {THREE.Vector3} axis1 - 第一個候選軸
 * @param {THREE.Vector3} axis2 - 第二個候選軸
 * @returns {{axis: THREE.Vector3, direction: number, axisName: string}} 旋轉軸、方向和軸名稱
 */
function selectRotationAxis(dragVector, axis1, axis2) {
    // 投影到兩個軸
    const proj1 = dragVector.dot(axis1);
    const proj2 = dragVector.dot(axis2);

    console.log(`[AxisSelection] Projections: axis1=${proj1.toFixed(2)}, axis2=${proj2.toFixed(2)}`);

    // 選擇投影絕對值較大的軸
    let selectedAxis, direction, axisName;

    if (Math.abs(proj1) > Math.abs(proj2)) {
        selectedAxis = axis1;
        direction = proj1 > 0 ? -1 : 1;  // 修復：反轉方向符號以匹配 Three.js 旋轉定義

        // 確定軸名稱
        if (axis1.x !== 0) axisName = 'x';
        else if (axis1.y !== 0) axisName = 'y';
        else axisName = 'z';
    } else {
        selectedAxis = axis2;
        direction = proj2 > 0 ? -1 : 1;  // 修復：反轉方向符號以匹配 Three.js 旋轉定義

        // 確定軸名稱
        if (axis2.x !== 0) axisName = 'x';
        else if (axis2.y !== 0) axisName = 'y';
        else axisName = 'z';
    }

    console.log(`[AxisSelection] Selected: ${axisName}, Direction: ${direction > 0 ? 'CW' : 'CCW'}`);

    return { axis: selectedAxis, direction, axisName };
}

/**
 * 根據軸和層值獲取層名稱
 * @param {string} axis - 軸名稱 ('x', 'y', 'z')
 * @param {number} value - 層值 (-1, 0, 1)
 * @returns {string} 層名稱
 */
function getLayerName(axis, value) {
    if (axis === 'x') {
        return value > 0 ? 'R' : (value < 0 ? 'L' : 'M');
    } else if (axis === 'y') {
        return value > 0 ? 'U' : (value < 0 ? 'D' : 'E');
    } else {
        return value > 0 ? 'F' : (value < 0 ? 'B' : 'S');
    }
}

// [已移除] startDragDetection - 舊的拖動檢測
// function startDragDetection(event, layer, intersect) {
//     isDragging = true;
//     dragStartX = event.clientX;
//     dragStartY = event.clientY;
//     dragLayer = layer;
//     dragIntersect = intersect;
//     const cubie = intersect.object.type === 'Mesh' ? intersect.object : intersect.object.parent;
//     dragFaceNormal = getClickedFaceNormal(intersect, cubie.position, layer);
//     dragRotationAxes = getPerpendicularAxes(dragFaceNormal);
//     console.log(`[DragStart] Face Normal: (${dragFaceNormal.x}, ${dragFaceNormal.y}, ${dragFaceNormal.z})`);
//     document.addEventListener('mousemove', onDragMove, false);
//     document.addEventListener('mouseup', onDragEnd, false);
//     controls.enabled = false;
// }

// [已移除] onDragMove - 舊的拖動移動處理(含錯誤旋轉邏輯)
// function onDragMove(event) {
//     if (!isDragging || isAnimating) return;
//     const deltaX = event.clientX - dragStartX;
//     const deltaY = event.clientY - dragStartY;
//     const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
//     if (distance < DRAG_THRESHOLD) return;
//     const rotationCommand = calculateRotationDirection(dragLayer, deltaX, deltaY);
//     if (rotationCommand) {
//         executeRotation(rotationCommand);
//         resetDragState();
//     }
// }

// ========== C. 拖動預覽處理 (Drag Preview - No Rotation) ==========

/**
 * 拖動預覽處理(不執行旋轉)
 * Formula: DragPreview = calculateDelta -> threshold -> calculateLayer -> highlightLayer × ~(executeRotation)
 */
function onMouseMovePreview(event) {
    if (isAnimating) return;

    const deltaX = event.clientX - dragStartPos.x;
    const deltaY = event.clientY - dragStartPos.y;
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

    // 降低拖動閾值以快速響應
    if (distance < 3) return;

    // 計算層信息(不執行旋轉)
    const layerInfo = calculateLayerFromDrag(deltaX, deltaY);

    if (layerInfo) {
        // 高亮層
        highlightLayer(layerInfo.cubies);
        console.log(`[DragPreview] 層高亮已應用: ${layerInfo.cubies.length} 個方塊`);
    }
}

/**
 * 從拖動計算層信息(純計算,不執行旋轉)
 * Formula: LayerCalculation = selectAxis(deltaX, deltaY) -> getCubies(axis, value) -> { axis, cubies }
 */
function calculateLayerFromDrag(deltaX, deltaY) {
    if (!clickedCubie || !clickedFaceNormal) return null;

    // 確定兩個可能的旋轉軸
    const axes = getPerpendicularAxes(clickedFaceNormal);

    // 基於屏幕空間選擇軸
    const { axisName, direction } = selectRotationAxisByScreen(
        deltaX,
        deltaY,
        axes.axis1,
        axes.axis2,
        camera
    );

    // 確定層位置
    const cubiePos = clickedCubie.position;
    let layerValue;
    if (axisName === 'x') {
        layerValue = Math.round(cubiePos.x);
    } else if (axisName === 'y') {
        layerValue = Math.round(cubiePos.y);
    } else {
        layerValue = Math.round(cubiePos.z);
    }

    // 收集層方塊
    const cubies = getCubiesInLayer(axisName, layerValue);

    console.log(`[LayerCalc] axis=${axisName}, value=${layerValue}, direction=${direction > 0 ? 'CW' : 'CCW'}, cubies=${cubies.length}`);

    return { axis: axisName, layerValue, cubies, direction };
}

/**
 * 清除所有高亮並移除事件監聽
 */
function onMouseUpClear() {
    // 清除所有高亮
    clearAllHighlights();

    // 移除事件監聽
    document.removeEventListener('mousemove', onMouseMovePreview, false);
    document.removeEventListener('mouseup', onMouseUpClear, false);

    // 清除記錄
    clickedCubie = null;
    clickedFaceNormal = null;

    console.log(`[MouseUp] 清除所有高亮並移除監聽器`);
}

function onDragEnd() {
    resetDragState();
}

function resetDragState() {
    isDragging = false;
    dragLayer = null;
    dragFaceNormal = null;
    dragRotationAxes = null;

    // [已移除] 舊的事件監聽器移除 - 將在階段 1 重新實現
    // document.removeEventListener('mousemove', onDragMove, false);
    // document.removeEventListener('mouseup', onDragEnd, false);

    // 重新啟用 OrbitControls
    if (!isAnimating) {
        controls.enabled = true;
    }
}

// [已移除] calculateRotationDirection - 舊的錯誤旋轉方向計算
// function calculateRotationDirection(layer, deltaX, deltaY) {
//     console.log(`\n========== [ThreeStepRotation] 簡化算法 ==========`);
//     if (!dragFaceNormal || !dragRotationAxes) {
//         console.error('[ThreeStepRotation] 缺少面法向量或旋轉軸資訊');
//         return null;
//     }
//     const worldDragVector = screenToWorldTransform(deltaX, deltaY, camera);
//     console.log(`[ThreeStepRotation] Screen Drag: (${deltaX}, ${deltaY})`);
//     console.log(`[ThreeStepRotation] World Drag: (${worldDragVector.x.toFixed(2)}, ${worldDragVector.y.toFixed(2)}, ${worldDragVector.z.toFixed(2)})`);
//     const { axis, direction, axisName } = selectRotationAxisByScreen(deltaX, deltaY, dragRotationAxes.axis1, dragRotationAxes.axis2, camera);
//     const cubie = dragIntersect.object.type === 'Mesh' ? dragIntersect.object : dragIntersect.object.parent;
//     const cubiePos = cubie.position;
//     let layerValue;
//     if (axisName === 'x') { layerValue = Math.round(cubiePos.x); }
//     else if (axisName === 'y') { layerValue = Math.round(cubiePos.y); }
//     else { layerValue = Math.round(cubiePos.z); }
//     const rotationCommand = {
//         layer: { axis: axisName, value: layerValue, name: getLayerName(axisName, layerValue), cubies: getCubiesInLayer(axisName, layerValue) },
//         axis: axisName, direction: direction, angle: direction * Math.PI / 2
//     };
//     console.log(`[ThreeStepRotation] Final: axis=${axisName}, direction=${direction > 0 ? 'CW' : 'CCW'}, layer=${rotationCommand.layer.name}(${layerValue})`);
//     console.log(`========== [ThreeStepRotation] 完成 ==========\n`);
//     return rotationCommand;
// }

// ========== 輔助函數: Inverse Kinematics (IK) 逆向運動學演算法 ==========
// Formula: IKDragSystem = ScreenToWorldTransform ∘ AxisSelectionEngine ∘ DirectionCalculator ∘ RotationCommandGenerator

// 輔助函數 1: 螢幕坐標轉世界坐標
// Formula: ScreenToWorldTransform(deltaX, deltaY, camera) = cameraRight × deltaX + cameraUp × (-deltaY)
function screenToWorldTransform(deltaX, deltaY, camera) {
    const cameraRight = new THREE.Vector3();
    const cameraUp = new THREE.Vector3();
    const cameraForward = new THREE.Vector3();

    // 從相機矩陣提取基底向量
    camera.matrix.extractBasis(cameraRight, cameraUp, cameraForward);

    // 計算世界空間拖動向量
    const worldDragVector = new THREE.Vector3();
    worldDragVector.addScaledVector(cameraRight, deltaX);
    worldDragVector.addScaledVector(cameraUp, -deltaY); // Y 軸反向

    return worldDragVector;
}

// 輔助函數 4: 檢測層名稱
// Formula: detectLayerName = Function(axis, value) -> layerName = (axis='x' & value=1) -> 'R' | (axis='x' & value=-1) -> 'L' | (axis='y' & value=1) -> 'U' | (axis='y' & value=-1) -> 'D' | (axis='z' & value=1) -> 'F' | (axis='z' & value=-1) -> 'B' | ~(上述條件) -> 'M'/'E'/'S'
function detectLayerName(axis, value) {
    const layerNameMap = {
        'x': { '-1': 'L', '0': 'M', '1': 'R' },
        'y': { '-1': 'D', '0': 'E', '1': 'U' },
        'z': { '-1': 'B', '0': 'S', '1': 'F' }
    };

    // 將浮點數四捨五入到最接近的整數
    const roundedValue = Math.round(value);

    if (layerNameMap[axis] && layerNameMap[axis][roundedValue] !== undefined) {
        return layerNameMap[axis][roundedValue];
    }

    // 後備邏輯（理論上不應該執行到這裡）
    console.warn(`detectLayerName: 無法識別層 - axis=${axis}, value=${value}`);
    return 'Unknown';
}

// ========== 模組 7: RotationExecution - 旋轉執行系統 ==========
function executeRotation(rotationCommand, isUndoAction = false) {
    if (isAnimating) return;

    console.log(`執行旋轉: ${rotationCommand.layer.name} 軸=${rotationCommand.axis} 方向=${rotationCommand.direction > 0 ? '順時針' : '逆時針'}`);

    // 開啟動畫鎖定
    isAnimating = true;

    // 新增：首次旋轉時自動啟動計時器（僅在 playing 狀態）
    if (!isUndoAction && cubeState.gameState === 'playing' && cubeState.timerStartTime === null) {
        cubeState.startTimer();
    }

    // 新增：增加步數計數（還原操作不計入步數）
    if (!isUndoAction && cubeState.gameState === 'playing') {
        cubeState.incrementMoveCount();
    }

    // 創建臨時旋轉群組
    const tempGroup = new THREE.Group();
    scene.add(tempGroup);

    // 添加面層小方塊到臨時群組
    const cubies = rotationCommand.layer.cubies;
    const cubieParents = [];

    cubies.forEach(cubie => {
        // 保存原始父物件
        cubieParents.push(cubie.parent);

        // 保存世界座標
        const worldPos = new THREE.Vector3();
        const worldQuat = new THREE.Quaternion();
        cubie.getWorldPosition(worldPos);
        cubie.getWorldQuaternion(worldQuat);

        // 從原父物件移除
        cubie.parent.remove(cubie);

        // 設置世界座標
        cubie.position.copy(worldPos);
        cubie.quaternion.copy(worldQuat);

        // 添加到臨時群組
        tempGroup.add(cubie);
    });

    // 執行旋轉動畫
    animateRotation(tempGroup, rotationCommand, () => {
        // 動畫完成回調 - 應用最終變換
        applyFinalTransform(tempGroup, cubies, cubeGroup);

        // 移除臨時群組
        scene.remove(tempGroup);

        // 更新狀態（只在非還原操作時記錄 history）
        if (!isUndoAction) {
            updateCubeState(rotationCommand);
        } else {
            // 還原操作只同步狀態，不記錄 history
            cubeState.syncState(cubeGroup);
        }

        // 釋放動畫鎖定
        isAnimating = false;
        controls.enabled = true;

        // 清除選擇
        clearSelection();

        // 新增：更新控制面板按鈕狀態
        cubeState.updateControlPanelState();

        console.log('✓ 旋轉完成');
    });
}

function applyFinalTransform(tempGroup, cubies, targetGroup) {
    // Formula: Transform = tempGroup.rotation -> cubie.worldPosition + cubie.worldRotation -> targetGroup
    cubies.forEach(cubie => {
        // 獲取世界座標和旋轉
        const worldPos = new THREE.Vector3();
        const worldQuat = new THREE.Quaternion();
        cubie.getWorldPosition(worldPos);
        cubie.getWorldQuaternion(worldQuat);

        // 從臨時群組移除
        tempGroup.remove(cubie);

        // 設置新位置和旋轉
        cubie.position.copy(worldPos);
        cubie.quaternion.copy(worldQuat);

        // 歸正位置到最接近的網格點（避免浮點誤差）
        cubie.position.x = Math.round(cubie.position.x);
        cubie.position.y = Math.round(cubie.position.y);
        cubie.position.z = Math.round(cubie.position.z);

        // 添加回主群組
        targetGroup.add(cubie);
    });
}

// ========== 模組 8: AnimationSystem - 旋轉動畫系統 ==========
// Formula: Animation = Tween(startValue, endValue, duration) × EasingFunc(easeInOutCubic) × RAF(interpolate) × onComplete(commitState + unlock) × AnimationLock(isAnimating)

const ANIMATION_DURATION = 400; // 毫秒
let currentAnimation = null;

function animateRotation(tempGroup, rotationCommand, onComplete) {
    // 緩動函數：easeInOutCubic
    const easeInOutCubic = (t) => {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    };

    const startTime = performance.now();
    const startAngle = 0;
    const endAngle = rotationCommand.angle;
    const axis = rotationCommand.axis;

    currentAnimation = {
        startTime: startTime,
        duration: ANIMATION_DURATION,
        update: function(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / ANIMATION_DURATION, 1);
            const easedProgress = easeInOutCubic(progress);

            // 計算當前角度
            const currentAngle = startAngle + (endAngle - startAngle) * easedProgress;

            // 應用旋轉
            if (axis === 'x') {
                tempGroup.rotation.x = currentAngle;
            } else if (axis === 'y') {
                tempGroup.rotation.y = currentAngle;
            } else if (axis === 'z') {
                tempGroup.rotation.z = currentAngle;
            }

            // 檢查動畫是否完成
            if (progress >= 1) {
                currentAnimation = null;
                onComplete();
                return false; // 停止動畫
            }

            return true; // 繼續動畫
        }
    };
}

function updateAnimation() {
    const anim = currentAnimation; // 保存當前動畫引用
    if (anim) {
        const continueAnimation = anim.update(performance.now());
        // 只有當動畫結束且沒有被新動畫替換時才清除
        if (!continueAnimation && currentAnimation === anim) {
            currentAnimation = null;
        }
    }
}

// ========== 模組 9: StateManagement - 狀態管理系統 ==========
// Formula: StateSystem = CubeStateClass × StateMatrix(27 cubies) × OperationHistory(queue) × UpdateMethod(applyRotation) × RestoreMethod(undoRotation) × TimerManagement × MoveCounter × GameState

class CubeState {
    constructor() {
        this.cubies = [];
        this.history = [];
        this.maxHistoryLength = 100;

        // 新增：計時器狀態
        this.timerStartTime = null;
        this.timerIntervalId = null;
        this.elapsedTime = 0; // 毫秒

        // 新增：步數計數器
        this.moveCount = 0;

        // 新增：遊戲狀態
        this.gameState = 'idle'; // 'idle' | 'scrambling' | 'playing' | 'solved'
    }

    initialize(cubeGroup) {
        // 初始化狀態矩陣
        this.cubies = [];
        cubeGroup.children.forEach((child, index) => {
            if (child.type === 'Mesh') {
                // 分配唯一 ID
                const id = `${child.position.x}_${child.position.y}_${child.position.z}`;
                child.userData.id = id;
                child.userData.originalIndex = index;

                this.cubies.push({
                    id: id,
                    position: child.position.clone(),
                    rotation: child.quaternion.clone(),
                    originalIndex: index
                });
            }
        });

        console.log(`✓ CubeState 初始化完成 (${this.cubies.length} 個小方塊)`);
    }

    updateState(rotationCommand) {
        // 記錄操作到歷史
        this.history.push({
            layer: rotationCommand.layer.name,
            axis: rotationCommand.axis,
            direction: rotationCommand.direction,
            timestamp: Date.now()
        });

        // 限制歷史長度
        if (this.history.length > this.maxHistoryLength) {
            this.history.shift();
        }

        // 更新狀態矩陣（在 applyFinalTransform 後同步）
        this.syncState(cubeGroup);

        console.log(`✓ 狀態已更新 (歷史記錄: ${this.history.length} 步)`);
    }

    syncState(cubeGroup) {
        // 同步當前狀態
        cubeGroup.children.forEach((child) => {
            if (child.type === 'Mesh' && child.userData.id) {
                const stateEntry = this.cubies.find(c => c.id === child.userData.id);
                if (stateEntry) {
                    stateEntry.position = child.position.clone();
                    stateEntry.rotation = child.quaternion.clone();
                }
            }
        });
    }

    getState() {
        return {
            cubies: this.cubies.map(c => ({...c})),
            history: [...this.history]
        };
    }

    undoLastRotation() {
        if (this.history.length === 0) {
            console.log('沒有可還原的操作');
            return null;
        }

        const lastOperation = this.history[this.history.length - 1];

        // 生成反向旋轉命令
        const undoCommand = {
            layer: {
                name: lastOperation.layer,
                axis: lastOperation.axis,
                cubies: getCubiesInLayer(lastOperation.axis, lastOperation.direction)
            },
            axis: lastOperation.axis,
            direction: -lastOperation.direction, // 反向
            angle: -lastOperation.direction * Math.PI / 2
        };

        // 移除最後一條歷史記錄（因為執行還原時會再次記錄）
        this.history.pop();

        return undoCommand;
    }

    serialize() {
        // 序列化狀態（為未來保存功能預留）
        return JSON.stringify({
            cubies: this.cubies,
            history: this.history
        });
    }

    deserialize(data) {
        // 反序列化狀態
        const state = JSON.parse(data);
        this.cubies = state.cubies;
        this.history = state.history;
    }

    // ========== 新增：計時器管理方法 ==========
    startTimer() {
        if (this.timerIntervalId !== null) return; // 避免重複啟動

        this.timerStartTime = Date.now() - this.elapsedTime;
        this.timerIntervalId = setInterval(() => {
            this.elapsedTime = Date.now() - this.timerStartTime;
            this.updateTimerDisplay();
        }, 100); // 每 100ms 更新一次（更流暢）

        console.log('✓ 計時器已啟動');
    }

    stopTimer() {
        if (this.timerIntervalId === null) return;

        clearInterval(this.timerIntervalId);
        this.timerIntervalId = null;

        console.log('✓ 計時器已停止');
    }

    resetTimer() {
        this.stopTimer();
        this.elapsedTime = 0;
        this.timerStartTime = null;
        this.updateTimerDisplay();

        console.log('✓ 計時器已重置');
    }

    updateTimerDisplay() {
        const totalSeconds = Math.floor(this.elapsedTime / 1000);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;

        const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

        const displayElement = document.querySelector('#timer-display .display-value');
        if (displayElement) {
            displayElement.textContent = formattedTime;
        }
    }

    // ========== 新增：步數計數器方法 ==========
    incrementMoveCount() {
        this.moveCount++;
        this.updateMoveCounterDisplay();
    }

    decrementMoveCount() {
        if (this.moveCount > 0) {
            this.moveCount--;
            this.updateMoveCounterDisplay();
        }
    }

    resetMoveCount() {
        this.moveCount = 0;
        this.updateMoveCounterDisplay();

        console.log('✓ 步數計數器已重置');
    }

    updateMoveCounterDisplay() {
        const displayElement = document.querySelector('#move-counter .display-value');
        if (displayElement) {
            displayElement.textContent = this.moveCount;
        }
    }

    // ========== 新增：遊戲狀態管理方法 ==========
    updateGameState(newState) {
        const validStates = ['idle', 'scrambling', 'playing', 'solved'];
        if (!validStates.includes(newState)) {
            console.error(`無效的遊戲狀態: ${newState}`);
            return;
        }

        this.gameState = newState;
        console.log(`✓ 遊戲狀態更新為: ${newState}`);

        // 根據狀態更新 UI
        this.updateControlPanelState();
    }

    updateControlPanelState() {
        const btnReset = document.getElementById('btn-reset');
        const btnScramble = document.getElementById('btn-scramble');
        const btnUndo = document.getElementById('btn-undo');

        if (!btnReset || !btnScramble || !btnUndo) return;

        // 根據遊戲狀態禁用/啟用按鈕
        if (this.gameState === 'scrambling' || isAnimating) {
            btnReset.disabled = true;
            btnScramble.disabled = true;
            btnUndo.disabled = true;
        } else {
            btnReset.disabled = false;
            btnScramble.disabled = false;
            btnUndo.disabled = this.history.length === 0;
        }
    }
}

// 全域狀態實例
let cubeState = new CubeState();

function updateCubeState(rotationCommand) {
    cubeState.updateState(rotationCommand);
}

// ========== 模組 4: RenderLoop - 渲染循環 ==========
// Formula: AnimationLoop = requestAnimationFrame -> controls.update -> animation.update -> renderer.render

function animate() {
    requestAnimationFrame(animate);

    // 更新動畫
    updateAnimation();

    // 更新控制器（阻尼效果需要）
    controls.update();

    // 渲染場景
    renderer.render(scene, camera);
}

// ========== 模組 10: ControlPanelFunctions - 控制面板功能 ==========
// Formula: ControlPanel = ResetFunction + ScrambleFunction + UndoFunction

// 重置功能
function handleReset() {
    if (isAnimating) return;

    if (confirm('確定要重置魔術方塊嗎？這將清除所有進度。')) {
        console.log('執行重置功能...');

        // 停止計時器
        cubeState.stopTimer();

        // 使用 userData.id 來恢復初始位置（格式：x_y_z）
        cubeGroup.children.forEach((child) => {
            if (child.type === 'Mesh' && child.userData.id) {
                const [x, y, z] = child.userData.id.split('_').map(Number);
                child.position.set(x, y, z);
                child.quaternion.set(0, 0, 0, 1); // 重置旋轉
            }
        });

        // 重置狀態
        cubeState.resetTimer();
        cubeState.resetMoveCount();
        cubeState.history = [];
        cubeState.updateGameState('idle');
        cubeState.syncState(cubeGroup);

        console.log('✓ 魔術方塊已重置');
    }
}

// 打亂功能
function handleScramble() {
    if (isAnimating) return;

    console.log('執行打亂功能...');

    // 更新遊戲狀態
    cubeState.updateGameState('scrambling');

    // 生成隨機打亂序列（20-30 次）
    const moveCount = 20 + Math.floor(Math.random() * 11); // 20-30
    const moves = generateRandomMoves(moveCount);

    console.log(`生成打亂序列: ${moveCount} 步`);

    // 執行打亂動畫序列
    executeScrambleSequence(moves, 0, () => {
        // 打亂完成後重置計時器和步數
        cubeState.resetTimer();
        cubeState.resetMoveCount();
        cubeState.history = []; // 清除打亂操作歷史
        cubeState.updateGameState('playing');

        console.log('✓ 魔術方塊已打亂，開始計時！');
    });
}

// 生成隨機旋轉命令
function generateRandomMoves(count) {
    const faces = ['R', 'L', 'U', 'D', 'F', 'B'];
    const axisMap = { 'R': 'x', 'L': 'x', 'U': 'y', 'D': 'y', 'F': 'z', 'B': 'z' };
    const directionMap = { 'R': 1, 'L': -1, 'U': 1, 'D': -1, 'F': 1, 'B': -1 };

    const moves = [];
    let lastFace = null;

    for (let i = 0; i < count; i++) {
        // 避免連續兩次旋轉同一面
        let face;
        do {
            face = faces[Math.floor(Math.random() * faces.length)];
        } while (face === lastFace);

        lastFace = face;

        const axis = axisMap[face];
        const direction = directionMap[face];

        moves.push({
            layer: {
                name: face,
                axis: axis,
                direction: direction  // 不預先獲取 cubies，在執行時動態獲取
            },
            axis: axis,
            direction: direction,
            angle: direction * Math.PI / 2
        });
    }

    return moves;
}

// 執行打亂動畫序列（遞迴）
function executeScrambleSequence(moves, index, onComplete) {
    if (index >= moves.length) {
        // 所有動作完成
        onComplete();
        return;
    }

    const move = moves[index];

    // 執行當前動作（使用較短的動畫時間以加快打亂速度）
    const originalDuration = ANIMATION_DURATION;

    executeRotationImmediate(move, originalDuration, () => {
        // 執行下一個動作
        executeScrambleSequence(moves, index + 1, onComplete);
    });
}

// 立即執行旋轉（不計入步數，用於打亂）
function executeRotationImmediate(rotationCommand, duration, onComplete) {
    if (isAnimating) {
        // 等待當前動畫完成
        setTimeout(() => executeRotationImmediate(rotationCommand, duration, onComplete), 50);
        return;
    }

    isAnimating = true;

    // 創建臨時旋轉群組
    const tempGroup = new THREE.Group();
    scene.add(tempGroup);

    // 動態獲取當前位置的 cubies（而非使用預先保存的引用）
    const cubies = getCubiesInLayer(rotationCommand.layer.axis, rotationCommand.layer.direction);

    cubies.forEach(cubie => {
        const worldPos = new THREE.Vector3();
        const worldQuat = new THREE.Quaternion();
        cubie.getWorldPosition(worldPos);
        cubie.getWorldQuaternion(worldQuat);

        cubie.parent.remove(cubie);
        cubie.position.copy(worldPos);
        cubie.quaternion.copy(worldQuat);
        tempGroup.add(cubie);
    });

    // 執行快速旋轉動畫（200ms 加速）
    animateRotationFast(tempGroup, rotationCommand, 200, () => {
        applyFinalTransform(tempGroup, cubies, cubeGroup);
        scene.remove(tempGroup);
        onComplete();
    });
}

// 快速旋轉動畫（用於打亂）
function animateRotationFast(tempGroup, rotationCommand, duration, onComplete) {
    const easeInOutCubic = (t) => {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    };

    const startTime = performance.now();
    const startAngle = 0;
    const endAngle = rotationCommand.angle;
    const axis = rotationCommand.axis;

    currentAnimation = {
        startTime: startTime,
        duration: duration,
        update: function(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const easedProgress = easeInOutCubic(progress);

            const currentAngle = startAngle + (endAngle - startAngle) * easedProgress;

            if (axis === 'x') {
                tempGroup.rotation.x = currentAngle;
            } else if (axis === 'y') {
                tempGroup.rotation.y = currentAngle;
            } else if (axis === 'z') {
                tempGroup.rotation.z = currentAngle;
            }

            if (progress >= 1) {
                currentAnimation = null;
                isAnimating = false;
                onComplete();
                return false;
            }

            return true;
        }
    };
}

// 還原功能
function handleUndo() {
    if (isAnimating || cubeState.history.length === 0) return;

    console.log('執行還原功能...');

    const undoCommand = cubeState.undoLastRotation();

    if (undoCommand) {
        // 減少步數（如果在 playing 狀態）
        if (cubeState.gameState === 'playing') {
            cubeState.decrementMoveCount();
        }

        // 執行反向旋轉（標記為還原操作）
        executeRotation(undoCommand, true);

        console.log('✓ 已還原上一步操作');
    }
}

// 初始化控制面板事件監聽
function initControlPanel() {
    const btnReset = document.getElementById('btn-reset');
    const btnScramble = document.getElementById('btn-scramble');
    const btnUndo = document.getElementById('btn-undo');

    if (btnReset) {
        btnReset.addEventListener('click', handleReset);
    }

    if (btnScramble) {
        btnScramble.addEventListener('click', handleScramble);
    }

    if (btnUndo) {
        btnUndo.addEventListener('click', handleUndo);
    }

    // 初始化顯示
    cubeState.updateTimerDisplay();
    cubeState.updateMoveCounterDisplay();
    cubeState.updateControlPanelState();

    console.log('✓ 控制面板已初始化');
}

// ========== 響應式設計 ==========
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});


// ========== 應用初始化 ==========
// Formula: Init = SceneSetup -> CubeModeling -> ControlsIntegration -> InteractionSetup -> StateInitialization -> RenderLoopStart

function init() {
    console.log('========== 魔術方塊應用啟動 ==========');
    initScene();
    buildRubiksCube();
    initControls();
    initRaycaster();
    cubeState.initialize(cubeGroup);
    initControlPanel(); // 新增：初始化控制面板

    animate();
    console.log('========== 應用運行中 (60 FPS) ==========');
    console.log('提示: 點擊並拖拽面層進行旋轉操作，或使用控制面板功能');
}

// 等待 DOM 載入完成後初始化
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}