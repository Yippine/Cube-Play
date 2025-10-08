// IK Algorithm Validation Test
// Formula: IKDragSystem = ScreenToWorldTransform ∘ AxisSelectionEngine ∘ DirectionCalculator

// 模擬 THREE.Vector3
class Vector3 {
    constructor(x = 0, y = 0, z = 0) {
        this.x = x;
        this.y = y;
        this.z = z;
    }

    set(x, y, z) {
        this.x = x;
        this.y = y;
        this.z = z;
        return this;
    }

    clone() {
        return new Vector3(this.x, this.y, this.z);
    }

    crossVectors(a, b) {
        this.x = a.y * b.z - a.z * b.y;
        this.y = a.z * b.x - a.x * b.z;
        this.z = a.x * b.y - a.y * b.x;
        return this;
    }

    dot(v) {
        return this.x * v.x + this.y * v.y + this.z * v.z;
    }

    addScaledVector(v, s) {
        this.x += v.x * s;
        this.y += v.y * s;
        this.z += v.z * s;
        return this;
    }
}

// 模擬 Camera
class Camera {
    constructor() {
        this.position = new Vector3(5, 5, 5);
        this.matrix = {
            extractBasis: function(right, up, forward) {
                // 簡化版本：標準視角的相機基底
                right.set(1, 0, 0);
                up.set(0, 1, 0);
                forward.set(0, 0, 1);
            }
        };
    }
}

// ========== IK 函數實現 ==========

function screenToWorldTransform(deltaX, deltaY, camera) {
    const cameraRight = new Vector3();
    const cameraUp = new Vector3();
    const cameraForward = new Vector3();

    camera.matrix.extractBasis(cameraRight, cameraUp, cameraForward);

    const worldDragVector = new Vector3();
    worldDragVector.addScaledVector(cameraRight, deltaX);
    worldDragVector.addScaledVector(cameraUp, -deltaY);

    return worldDragVector;
}

function calculateTangent(axis, cubiePos) {
    const axisVector = new Vector3();

    if (axis === 'x') {
        axisVector.set(1, 0, 0);
    } else if (axis === 'y') {
        axisVector.set(0, 1, 0);
    } else {
        axisVector.set(0, 0, 1);
    }

    const tangent = new Vector3();
    tangent.crossVectors(axisVector, cubiePos);

    return tangent;
}

function selectBestAxis(cubiePos, worldDragVector, excludeAxis = null) {
    const axes = ['x', 'y', 'z'];
    let bestAxis = null;
    let maxDot = -Infinity;
    let bestDotProduct = 0;

    for (const axis of axes) {
        // 排除垂直於面的軸（layer.axis）
        if (axis === excludeAxis) continue;

        const tangent = calculateTangent(axis, cubiePos);
        const dotProduct = tangent.dot(worldDragVector);

        if (Math.abs(dotProduct) > maxDot) {
            maxDot = Math.abs(dotProduct);
            bestAxis = axis;
            bestDotProduct = dotProduct;
        }
    }

    return { axis: bestAxis, dotProduct: bestDotProduct };
}

// ========== 測試執行 ==========

console.log('========== IK Algorithm Validation Test ==========\n');

let totalTests = 0;
let passedTests = 0;

function test(name, condition, message) {
    totalTests++;
    if (condition) {
        console.log(`✅ PASS: ${name} - ${message}`);
        passedTests++;
    } else {
        console.log(`❌ FAIL: ${name} - ${message}`);
    }
}

// 測試 1: screenToWorldTransform
const camera = new Camera();
const worldVec = screenToWorldTransform(100, 50, camera);
test('screenToWorldTransform', worldVec instanceof Vector3, `返回 Vector3: (${worldVec.x}, ${worldVec.y}, ${worldVec.z})`);

// 測試 2: calculateTangent
const cubiePos = new Vector3(1, 1, 0);
const tangent = calculateTangent('z', cubiePos);
// z 軸 (0,0,1) × (1,1,0) = (1*0 - 0*1, 0*1 - 1*0, 1*1 - 1*0) = (0-0, 0-0, 1-0) = (0, 0, 1) 錯誤!
// 正確: (0,0,1) × (1,1,0) = (0*0 - 1*1, 1*1 - 0*0, 0*1 - 0*1) = (-1, 1, 0)
test('calculateTangent', tangent.x === -1 && tangent.y === 1 && tangent.z === 0,
    `z × (1,1,0) = (${tangent.x}, ${tangent.y}, ${tangent.z}), 期望 (-1, 1, 0)`);

// 測試 3: selectBestAxis (無排除)
const worldDrag = new Vector3(-1, 1, 0);
const result = selectBestAxis(cubiePos, worldDrag);
// tangent_z = (-1, 1, 0) · worldDrag = (-1)*(-1) + 1*1 + 0*0 = 1 + 1 = 2
test('selectBestAxis (無排除)', result.axis === 'z',
    `選擇軸: ${result.axis}, 點積: ${result.dotProduct.toFixed(3)}`);

// 測試 3b: selectBestAxis (排除 y 軸)
const result2 = selectBestAxis(cubiePos, worldDrag, 'y');
test('selectBestAxis (排除 y)', result2.axis === 'z',
    `選擇軸: ${result2.axis}, 點積: ${result2.dotProduct.toFixed(3)}`);

// 測試 4: 多個路徑驗證
console.log('\n========== 路徑驗證測試 ==========\n');

const testPaths = [
    { cubiePos: [1, 1, 0], dragVector: [100, 0], excludeAxis: 'y', expectedAxis: 'z', desc: 'U面右拖(排除y)' },
    { cubiePos: [1, 1, 0], dragVector: [0, 100], excludeAxis: 'y', expectedAxis: 'z', desc: 'U面下拖(排除y)' },
    { cubiePos: [1, 0, 1], dragVector: [100, 0], excludeAxis: 'z', expectedAxis: 'y', desc: 'F面右拖(排除z)' },
    { cubiePos: [1, 0, 1], dragVector: [0, 100], excludeAxis: 'z', expectedAxis: 'x', desc: 'F面下拖(排除z)' },
    { cubiePos: [1, 1, 1], dragVector: [100, 0], excludeAxis: 'x', expectedAxis: 'z', desc: 'R面右拖(排除x)' },
    { cubiePos: [1, 1, 1], dragVector: [0, 100], excludeAxis: 'x', expectedAxis: 'z', desc: 'R面下拖(排除x)' }
];

testPaths.forEach((path, index) => {
    const pos = new Vector3(...path.cubiePos);
    const worldDrag = screenToWorldTransform(path.dragVector[0], path.dragVector[1], camera);
    const result = selectBestAxis(pos, worldDrag, path.excludeAxis);

    test(`路徑 ${index + 1}`, result.axis === path.expectedAxis,
        `${path.desc}: 期望 ${path.expectedAxis}, 得到 ${result.axis} (點積: ${result.dotProduct.toFixed(2)})`);
});

// 總結
console.log(`\n========== 測試總結 ==========`);
console.log(`總計: ${totalTests} | 通過: ${passedTests} | 失敗: ${totalTests - passedTests}`);
console.log(`成功率: ${Math.round(passedTests / totalTests * 100)}%\n`);

if (passedTests === totalTests) {
    console.log('🎉 所有測試通過！IK 演算法實現正確。');
    process.exit(0);
} else {
    console.log('⚠️ 存在測試失敗，需要調整演算法。');
    process.exit(1);
}
